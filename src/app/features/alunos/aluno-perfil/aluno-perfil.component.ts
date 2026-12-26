import { Location } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { EMPTY, Observable, Subject, forkJoin, of } from 'rxjs';
import { catchError, map, startWith, switchMap, takeUntil } from 'rxjs/operators';
import {
  Acompanhamento, AlunoResponse, HistoricoAluno, IntervencaoHistorico, MatriculaAlunoResponse, ObservacaoHistorico, Situacao,
} from '../../../core/models/aluno.model';
import { RESULTADOS, prazoVencido } from '../../../core/models/intervencao.model';
import { TurmaResponse } from '../../../core/models/turma.model';
import { AlunoService } from '../../../core/services/aluno.service';
import { AuthService } from '../../../core/services/auth.service';
import { TurmaService } from '../../../core/services/turma.service';
import { APARENCIA, ORDEM } from '../../../shared/components/anel-acompanhamento/anel-acompanhamento.component';
import { dataLocal, formatarDataBr, hojeIso, idadeEmAnos } from '../../../shared/utils/datas';
import { salvarArquivo, slugArquivo } from '../../../shared/utils/download';
import { labelSerie } from '../../../shared/utils/rotulos';
import { AlunoDialogComponent } from '../aluno-dialog/aluno-dialog.component';
import { ContatoDialogComponent, ContatoDialogData } from '../contato-dialog/contato-dialog.component';
import { ContatoFamilia, MEIOS } from '../../../core/models/contato.model';
import { Falta, FrequenciaAluno, FrequenciaService } from '../../../core/services/frequencia.service';
import {
  JustificarFaltaData, JustificarFaltaDialogComponent,
} from '../../../shared/components/justificar-falta-dialog/justificar-falta-dialog.component';
import { ContatoService } from '../../../core/services/contato.service';
import { AlunoTrocarTurmaDialogComponent } from '../aluno-trocar-turma-dialog/aluno-trocar-turma-dialog.component';

interface TimelineItem {
  tipo: 'obs' | 'int' | 'contato';
  data: string;
  obs?: ObservacaoHistorico;
  int?: IntervencaoHistorico;
  contato?: ContatoFamilia;
}

const ITENS_POR_VEZ = 10;
const FALTAS_VISIVEIS = 5;

/** Página do aluno (/alunos/:id): acompanhamento, linha do tempo, dados e ações do cargo. */
@Component({
  selector: 'app-aluno-perfil',
  standalone: false,
  templateUrl: './aluno-perfil.component.html',
  styleUrl: './aluno-perfil.component.scss',
})
export class AlunoPerfilComponent implements OnInit, OnDestroy {

  aluno: AlunoResponse | null = null;
  turmas: TurmaResponse[] = [];
  acompanhamento: Acompanhamento | null = null;
  historico: HistoricoAluno | null = null;
  historicoTurmas: MatriculaAlunoResponse[] = [];
  /** null = não carregou. */
  contatos: ContatoFamilia[] | null = null;
  timeline: TimelineItem[] = [];
  visiveis = ITENS_POR_VEZ;

  /** null = não carregou. */
  frequencia: FrequenciaAluno | null = null;
  faltasVisiveis = FALTAS_VISIVEIS;

  carregando = true;
  erro = '';
  atualizando = false;
  baixandoPdf = false;

  readonly role: string;
  readonly MEIOS = MEIOS;
  private readonly idUsuario: number;
  private readonly idInstituicao: number;
  private readonly veioDeOutraTela: boolean;
  private readonly recarregar$ = new Subject<void>();
  private readonly destruido$ = new Subject<void>();

  constructor(
    private alunoService: AlunoService,
    private turmaService: TurmaService,
    private contatoService: ContatoService,
    private frequenciaService: FrequenciaService,
    private route: ActivatedRoute,
    private router: Router,
    private location: Location,
    private dialog: MatDialog,
    private snack: MatSnackBar,
    authService: AuthService,
  ) {
    const usuario = authService.getUsuarioLogado();
    this.role = usuario?.role ?? '';
    this.idUsuario = usuario?.idUsuario ?? 0;
    this.idInstituicao = usuario?.idInstituicao ?? 0;
    const navegacao = this.router.getCurrentNavigation();
    // Link antigo (?aluno=) chega por redirecionamento: não há tela anterior para onde voltar.
    this.veioDeOutraTela = !!navegacao?.previousNavigation && !navegacao.extras.replaceUrl;
  }

  ngOnInit(): void {
    // A busca global troca o :id sem recriar o componente.
    this.route.paramMap.pipe(
      map(p => Number(p.get('id'))),
      switchMap(id => {
        this.carregando = true;
        this.aluno = null;
        this.visiveis = ITENS_POR_VEZ;
        this.faltasVisiveis = FALTAS_VISIVEIS;
        return this.recarregar$.pipe(startWith(undefined), switchMap(() => this.buscar(id)));
      }),
      takeUntil(this.destruido$),
    ).subscribe(r => {
      this.aluno = r.aluno;
      this.turmas = r.turmas;
      this.acompanhamento = r.acompanhamento;
      this.historico = r.historico;
      this.historicoTurmas = r.matriculas;
      this.contatos = r.contatos;
      this.frequencia = r.frequencia;
      this.timeline = this.montarTimeline(r.historico, r.contatos ?? []);
      this.erro = '';
      this.carregando = false;
    });
  }

  ngOnDestroy(): void {
    this.destruido$.next();
    this.destruido$.complete();
  }

  /** Só o cadastro do aluno é indispensável; o resto some da tela se falhar. */
  private buscar(id: number) {
    return forkJoin({
      aluno: this.alunoService.buscar(id),
      turmas: this.turmaService.listar(this.idInstituicao).pipe(catchError(() => of([] as TurmaResponse[]))),
      acompanhamento: this.isSecretaria ? of(null)
        : this.alunoService.acompanhamento(id).pipe(catchError(() => of(null))),
      historico: this.isSecretaria ? of(null)
        : this.alunoService.historico(id).pipe(catchError(() => of(null))),
      frequencia: this.frequenciaService.doAluno(id).pipe(catchError(() => of(null))),
      contatos: !this.veContatos ? of(null)
        : this.contatoService.listar(id).pipe(catchError(() => of(null))),
      matriculas: this.isProfessor ? of([] as MatriculaAlunoResponse[])
        : this.alunoService.historicoTurmas(id).pipe(catchError(() => of([] as MatriculaAlunoResponse[]))),
    }).pipe(catchError(e => {
      this.carregando = false;
      this.erro = e.status === 403 ? 'Este aluno não está nas suas turmas.'
        : e.status === 404 ? 'Aluno não encontrado.'
        : 'Não foi possível carregar o aluno.';
      return EMPTY;
    }));
  }

  private montarTimeline(historico: HistoricoAluno | null, contatos: ContatoFamilia[]): TimelineItem[] {
    const observacoes = historico?.observacoes ?? [];
    return [
      ...observacoes.map(o => ({ tipo: 'obs' as const, data: o.dataObservacao, obs: o })),
      ...observacoes.flatMap(o => o.intervencoes.map(i => ({ tipo: 'int' as const, data: i.dataIntervencao, int: i }))),
      ...contatos.map(c => ({ tipo: 'contato' as const, data: c.data, contato: c })),
    ].sort((a, b) => dataLocal(b.data)!.getTime() - dataLocal(a.data)!.getTime());
  }

  get isOrientador(): boolean { return this.role === 'ORIENTADOR'; }
  get isProfessor(): boolean { return this.role === 'PROFESSOR'; }
  get isSecretaria(): boolean { return this.role === 'SECRETARIA'; }
  /** Assunto da família: fica com orientação, direção e o professor que conversou. */
  get veContatos(): boolean { return ['ORIENTADOR', 'DIRETOR', 'PROFESSOR'].includes(this.role); }

  /** Laranja ou vermelho em algum sinal e nenhuma intervenção aberta. */
  get pedeAcao(): boolean {
    const a = this.acompanhamento;
    if (!a || a.comportamento.emAcompanhamento || this.aluno?.statusAluno !== 'ATIVO') return false;
    return [a.comportamento, a.frequencia, ...a.aprendizagem.disciplinas]
      .some(x => x.situacao === 'LARANJA' || x.situacao === 'VERMELHO');
  }

  get temNotas(): boolean {
    return !!this.acompanhamento?.aprendizagem.disciplinas.some(d => d.notas.length);
  }

  /** O mesmo recorte de situacaoInicial: professor compara só o comportamento. */
  private get situacaoAgora(): Situacao | null {
    const a = this.acompanhamento;
    if (!a) return null;
    if (this.isProfessor) return a.comportamento.situacao;
    return [a.comportamento, a.frequencia, ...a.aprendizagem.disciplinas]
      .map(x => x.situacao)
      .reduce((x, y) => ORDEM.indexOf(y) > ORDEM.indexOf(x) ? y : x);
  }

  /** "Situação ao abrir: Agir agora → hoje: Acompanhar" */
  antesEDepois(i: IntervencaoHistorico): string {
    const agora = this.situacaoAgora;
    if (!i.situacaoInicial || !agora) return '';
    return `${this.isProfessor ? 'Atitudinal' : 'Situação'} ao abrir: ${APARENCIA[i.situacaoInicial].rotulo} → hoje: ${APARENCIA[agora].rotulo}`;
  }

  /** Prazo enquanto está aberta; resultado depois de concluída. */
  prazoOuResultado(i: IntervencaoHistorico): string {
    if (i.status === 'CONCLUIDA') return i.resultado ? `Resultado: ${RESULTADOS[i.resultado].toLowerCase()}` : '';
    return i.prazo ? `Prazo: ${formatarDataBr(i.prazo)}` : '';
  }

  vencida(i: IntervencaoHistorico): boolean {
    return prazoVencido(i, hojeIso());
  }

  get resumoFrequencia(): string {
    const f = this.frequencia!;
    const justificadas = f.justificadas ? `, ${f.justificadas} ${f.justificadas === 1 ? 'justificada' : 'justificadas'}` : '';
    return `${f.percentual}% de presença · ${f.faltas} ${f.faltas === 1 ? 'falta' : 'faltas'} em ${f.dias} ${f.dias === 1 ? 'dia' : 'dias'}${justificadas}`;
  }

  mostrarTodasAsFaltas(): void {
    this.faltasVisiveis = this.frequencia!.ausencias.length;
  }

  justificar(falta: Falta): void {
    this.dialog.open<JustificarFaltaDialogComponent, JustificarFaltaData, boolean>(JustificarFaltaDialogComponent, {
      width: '400px',
      data: { idAluno: this.aluno!.id, nomeAluno: this.aluno!.nomeAluno, falta }
    }).afterClosed().subscribe(ok => { if (ok) this.recarregar(); });
  }

  retornoAtrasado(c: ContatoFamilia): boolean {
    return !c.retornoFeitoEm && !!c.dataRetorno && c.dataRetorno < hojeIso();
  }

  /** Descrição da intervenção ligada ao contato, se a pessoa a vê. */
  intervencaoDoContato(c: ContatoFamilia): string {
    return this.intervencoes.find(i => i.id === c.idIntervencao)?.descricao ?? '';
  }

  podeApagarContato(c: ContatoFamilia): boolean {
    return c.idUsuario === this.idUsuario;
  }

  registrarContato(retornoDe?: ContatoFamilia): void {
    this.dialog.open<ContatoDialogComponent, ContatoDialogData, boolean>(ContatoDialogComponent, {
      width: '480px',
      data: { aluno: this.aluno!, intervencoes: this.intervencoes, retornoDe }
    }).afterClosed().subscribe(ok => { if (ok) this.recarregar(); });
  }

  concluirRetorno(c: ContatoFamilia): void {
    this.contatoService.concluirRetorno(c.idAluno, c.id).subscribe({
      next: () => {
        this.snack.open('Retorno concluído.', '', { duration: 3000 });
        this.recarregar();
      },
      error: () => this.snack.open('Erro ao concluir o retorno.', 'Fechar', { duration: 4000 })
    });
  }

  apagarContato(c: ContatoFamilia): void {
    if (!confirm('Apagar este contato? Não dá para desfazer.')) return;
    this.contatoService.excluir(c.idAluno, c.id).subscribe({
      next: () => {
        this.snack.open('Contato apagado.', '', { duration: 3000 });
        this.recarregar();
      },
      error: () => this.snack.open('Erro ao apagar o contato.', 'Fechar', { duration: 4000 })
    });
  }

  private get intervencoes(): IntervencaoHistorico[] {
    return (this.historico?.observacoes ?? []).flatMap(o => o.intervencoes);
  }

  get nomeTurmaAtual(): string {
    const idTurma = this.aluno?.idTurma;
    return this.turmas.find(t => t.id === idTurma)?.nomeTurma
      ?? this.historicoTurmas.find(m => m.statusMatricula === 'ATIVA')?.nomeTurma
      ?? 'Sem turma';
  }

  get nascimento(): string {
    const data = this.aluno?.dataNascimentoAluno;
    return data ? `${formatarDataBr(data)} · ${idadeEmAnos(data)} anos` : '—';
  }

  get rotuloStatus(): string {
    return this.aluno?.statusAluno === 'ATIVO' ? 'Ativo'
      : this.aluno?.statusAluno === 'TRANSFERIDO' ? 'Transferido' : 'Inativo';
  }

  /** Volta para onde a pessoa estava (com os filtros); aberto por link, vai para a lista. */
  voltar(): void {
    if (this.veioDeOutraTela) this.location.back();
    else this.router.navigate(['/alunos']);
  }

  recarregar(): void {
    this.recarregar$.next();
  }

  tentarDeNovo(): void {
    this.carregando = true;
    this.erro = '';
    this.recarregar();
  }

  mostrarMais(): void {
    this.visiveis += ITENS_POR_VEZ;
  }

  abrirIntervencao(): void {
    this.router.navigate(['/intervencoes'], {
      queryParams: { observacao: this.acompanhamento!.comportamento.idObservacaoPrincipal, aluno: this.aluno!.id }
    });
  }

  novaObservacao(): void {
    this.router.navigate(['/observacoes'], { queryParams: { novaObservacao: 'true', idAluno: this.aluno!.id } });
  }

  verObservacoes(): void {
    this.router.navigate(['/observacoes'], {
      queryParams: { filtroAluno: this.aluno!.id, nomeAluno: this.aluno!.nomeAluno }
    });
  }

  transferir(): void {
    if (!confirm(`Marcar "${this.aluno!.nomeAluno}" como transferido?`)) return;
    this.mudarSituacao(this.alunoService.transferir(this.aluno!.id), 'Aluno transferido.', 'Erro ao transferir.');
  }

  desativar(): void {
    if (!confirm(`Desativar "${this.aluno!.nomeAluno}"?`)) return;
    this.mudarSituacao(this.alunoService.desativar(this.aluno!.id), 'Aluno desativado.', 'Erro ao desativar.');
  }

  reativar(): void {
    if (!confirm(`Reativar "${this.aluno!.nomeAluno}"?`)) return;
    this.mudarSituacao(this.alunoService.reativar(this.aluno!.id), 'Aluno reativado.', 'Erro ao reativar.');
  }

  private mudarSituacao(acao: Observable<AlunoResponse>, sucesso: string, falha: string): void {
    this.atualizando = true;
    acao.subscribe({
      next: () => {
        this.atualizando = false;
        this.snack.open(sucesso, '', { duration: 3000 });
        this.recarregar();
      },
      error: () => {
        this.atualizando = false;
        this.snack.open(falha, 'Fechar', { duration: 4000 });
      }
    });
  }

  trocarTurma(): void {
    this.dialog.open(AlunoTrocarTurmaDialogComponent, {
      width: '380px',
      data: { aluno: this.aluno, turmas: this.turmas, idInstituicao: this.idInstituicao }
    }).afterClosed().subscribe(ok => { if (ok) this.recarregar(); });
  }

  editar(): void {
    this.dialog.open(AlunoDialogComponent, {
      width: '480px',
      data: { idInstituicao: this.idInstituicao, aluno: this.aluno }
    }).afterClosed().subscribe(ok => { if (ok) this.recarregar(); });
  }

  imprimirFicha(): void {
    const turma = this.nomeTurmaAtual;
    const dataNasc = this.nascimento;
    const responsavel = this.aluno!.nomeResponsavel ?? '—';
    const telefone = this.aluno!.telefoneResponsavel ?? '—';
    const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8">
<title>Ficha do Aluno — ${this.aluno!.nomeAluno}</title>
<style>
  body{font-family:Arial,sans-serif;margin:40px;color:#111;font-size:14px}
  h1{font-size:20px;margin-bottom:4px}
  .sub{color:#555;font-size:12px;margin-bottom:24px}
  table{width:100%;border-collapse:collapse;margin-top:16px}
  td{padding:8px 12px;border-bottom:1px solid #ddd;vertical-align:top}
  td:first-child{font-weight:600;width:160px;color:#444}
  .badge{display:inline-block;padding:2px 10px;border-radius:12px;font-size:12px;font-weight:700;
    background:${this.aluno!.statusAluno==='ATIVO'?'#dcfce7':'#fee2e2'};
    color:${this.aluno!.statusAluno==='ATIVO'?'#166534':'#991b1b'}}
  .footer{margin-top:32px;font-size:11px;color:#999;border-top:1px solid #eee;padding-top:8px}
  @media print{body{margin:20px}}
</style></head><body>
<h1>Ficha do Aluno</h1>
<div class="sub">Gerado em ${new Date().toLocaleDateString('pt-BR', {day:'2-digit',month:'long',year:'numeric'})}</div>
<table>
  <tr><td>Nome</td><td>${this.aluno!.nomeAluno}</td></tr>
  <tr><td>Matrícula</td><td>${this.aluno!.matriculaAluno}</td></tr>
  <tr><td>Status</td><td><span class="badge">${this.aluno!.statusAluno}</span></td></tr>
  <tr><td>Turma</td><td>${turma}</td></tr>
  <tr><td>Data de nascimento</td><td>${dataNasc}</td></tr>
  <tr><td>Cadastrado em</td><td>${this.formatarData(this.aluno!.criadoEm)}</td></tr>
  <tr><td>Responsável</td><td>${responsavel}</td></tr>
  <tr><td>Telefone</td><td>${telefone}</td></tr>
</table>
<div class="footer">Plataforma Pedagógica — documento gerado automaticamente</div>
<script>window.onload=()=>{window.print();}</script>
</body></html>`;
    const w = window.open('', '_blank', 'width=700,height=900');
    if (w) { w.document.write(html); w.document.close(); }
  }

  labelSerie(serie: string): string {
    return labelSerie(serie);
  }

  formatarData(iso: string): string {
    return formatarDataBr(iso);
  }

  baixarHistoricoPdf(): void {
    const { id, nomeAluno } = this.aluno!;
    this.baixandoPdf = true;
    this.alunoService.baixarHistoricoPdf(id).subscribe({
      next: blob => {
        salvarArquivo(blob, `historico-${slugArquivo(nomeAluno)}.pdf`);
        this.baixandoPdf = false;
      },
      error: () => {
        this.baixandoPdf = false;
        this.snack.open('Não foi possível gerar o PDF do histórico.', 'Fechar', { duration: 4000 });
      }
    });
  }
}
