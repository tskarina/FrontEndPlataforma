import { formatarDataBr, hojeIso } from '../../../shared/utils/datas';
import { Component, OnInit } from '@angular/core';
import { forkJoin } from 'rxjs';
import { ActivatedRoute } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { IntervencaoService } from '../../../core/services/intervencao.service';
import { ObservacaoService } from '../../../core/services/observacao.service';
import { ComentarioService } from '../../../core/services/comentario.service';
import { AuthService } from '../../../core/services/auth.service';
import { IntervencaoResponse, RESULTADOS, ResultadoIntervencao, StatusIntervencao, prazoVencido } from '../../../core/models/intervencao.model';
import { ObservacaoResponse } from '../../../core/models/observacao.model';
import { TurmaService } from '../../../core/services/turma.service';
import { ComentarioResponse } from '../../../core/models/comentario.model';
import { IntervencaoDialogComponent } from '../intervencao-dialog/intervencao-dialog.component';
import { IntervencaoAcaoData, IntervencaoAcaoDialogComponent } from '../intervencao-acao-dialog/intervencao-acao-dialog.component';
import { ConfirmDialogComponent } from '../../../shared/confirm-dialog/confirm-dialog.component';

interface IntervencaoCard extends IntervencaoResponse {
  observacao?: ObservacaoResponse;
}

/** Um card da visão "Por aluno": as intervenções de um aluno (ou da turma toda). */
interface GrupoIntervencoes {
  chave: string;
  titulo: string;
  subtitulo: string;
  tipo: 'aluno' | 'turma';
  idAluno?: number;
  idTurma?: number;
  itens: IntervencaoCard[];   // mais recente primeiro
  pendentes: number;          // abertas + em andamento
  porStatus: { status: string; total: number }[];
}

type ModoVisao = 'aluno' | 'recentes';
const CHAVE_MODO = 'intervencoes.modo';
const ORDEM_STATUS = ['ABERTA', 'EM_ANDAMENTO', 'CONCLUIDA'];

@Component({
  selector: 'app-intervencao-list',
  standalone: false,
  templateUrl: './intervencao-list.component.html',
  styleUrl: './intervencao-list.component.scss'
})
export class IntervencaoListComponent implements OnInit {
  itens: IntervencaoCard[] = [];
  filtradas: IntervencaoCard[] = [];
  grupos: GrupoIntervencoes[] = [];
  gruposAbertos: Record<string, boolean> = {};
  modo: ModoVisao = (localStorage.getItem(CHAVE_MODO) as ModoVisao) ?? 'aluno';
  private nomesTurmas = new Map<number, string>();
  carregando = true;
  filtroStatus = '';

  comentariosMap: Record<number, ComentarioResponse[]> = {};
  comentariosAbertos: Record<number, boolean> = {};
  comentariosCarregando: Record<number, boolean> = {};
  enviandoComentario: Record<number, boolean> = {};

  private idInstituicao!: number;
  idUsuario!: number;

  statusOpcoes = [
    { valor: '', label: 'Todas' },
    { valor: 'ABERTA', label: 'Abertas' },
    { valor: 'EM_ANDAMENTO', label: 'Em andamento' },
    { valor: 'VENCIDA', label: 'Prazo vencido' },
    { valor: 'CONCLUIDA', label: 'Concluídas' },
  ];

  constructor(
    private intervencaoService: IntervencaoService,
    private obsService: ObservacaoService,
    private turmaService: TurmaService,
    private comentarioService: ComentarioService,
    private authService: AuthService,
    private route: ActivatedRoute,
    private dialog: MatDialog,
    private snack: MatSnackBar,
  ) {}

  ngOnInit(): void {
    const usuario = this.authService.getUsuarioLogado();
    if (usuario) {
      this.idInstituicao = usuario.idInstituicao;
      this.idUsuario = usuario.idUsuario;
    }
    // Vindo do painel: "Alunos com intervenção" abre já agrupado por aluno.
    const modoParam = this.route.snapshot.queryParamMap.get('modo');
    if (modoParam === 'aluno' || modoParam === 'recentes') { this.modo = modoParam; }
    const status = this.route.snapshot.queryParamMap.get('status');
    if (status) { this.filtroStatus = status; }
    this.carregar();
    // Vindo da ficha do aluno: já abre a intervenção ligada à observação que pesou.
    const idObservacao = Number(this.route.snapshot.queryParamMap.get('observacao'));
    const idAluno = Number(this.route.snapshot.queryParamMap.get('aluno'));
    if (idObservacao) { this.abrirDialog(idAluno || undefined, undefined, idObservacao); }
  }

  carregar(): void {
    this.carregando = true;
    forkJoin({
      intervencoes: this.intervencaoService.listar(this.idInstituicao),
      observacoes: this.obsService.listar(this.idInstituicao),
      turmas: this.turmaService.listar(this.idInstituicao),
    }).subscribe({
      next: ({ intervencoes, observacoes, turmas }) => {
        this.nomesTurmas = new Map(turmas.map(t => [t.id, t.nomeTurma]));
        const obsPorId = new Map(observacoes.map(o => [o.id, o]));
        this.itens = intervencoes.map(i => ({ ...i, observacao: obsPorId.get(i.idObservacao) }));
        this.aplicarFiltro();
        this.carregando = false;
      },
      error: () => {
        this.snack.open('Erro ao carregar intervenções.', 'Fechar', { duration: 4000 });
        this.carregando = false;
      }
    });
  }

  aplicarFiltro(): void {
    this.filtradas = this.filtroStatus === 'VENCIDA'
      ? this.itens.filter(i => this.vencida(i))
      : this.filtroStatus
      ? this.itens.filter(i => i.status === this.filtroStatus)
      : [...this.itens];
    this.agrupar();
  }

  // ── Visão "Por aluno" ────────────────────────────────

  get mostrarGrupos(): boolean {
    return this.modo === 'aluno';
  }

  mudarModo(modo: ModoVisao): void {
    this.modo = modo;
    localStorage.setItem(CHAVE_MODO, modo);
  }

  private agrupar(): void {
    const mapa = new Map<string, GrupoIntervencoes>();
    const grupo = (chave: string, base: Pick<GrupoIntervencoes, 'titulo' | 'tipo' | 'idAluno' | 'idTurma'>) => {
      let g = mapa.get(chave);
      if (!g) {
        g = { chave, subtitulo: '', ...base, itens: [], pendentes: 0, porStatus: [] };
        mapa.set(chave, g);
      }
      return g;
    };

    for (const item of this.filtradas) {
      const obs = item.observacao;
      if (!obs) {
        grupo('sem-vinculo', { titulo: 'Sem aluno identificado', tipo: 'turma' }).itens.push(item);
      } else if (obs.escopo === 'TURMA' || obs.sujeitos.length === 0) {
        grupo(`turma-${obs.idTurma}`, { titulo: 'Turma toda', tipo: 'turma', idTurma: obs.idTurma }).itens.push(item);
      } else {
        // Intervenção sobre uma observação com dois alunos aparece no card de cada um.
        for (const s of obs.sujeitos) {
          grupo(`aluno-${s.idAluno}`, {
            titulo: s.nomeAluno ?? 'Aluno', tipo: 'aluno', idAluno: s.idAluno, idTurma: obs.idTurma,
          }).itens.push(item);
        }
      }
    }

    const grupos = [...mapa.values()];
    for (const g of grupos) {
      g.itens.sort((a, b) => b.dataIntervencao.localeCompare(a.dataIntervencao) || b.id - a.id);
      g.idTurma = g.itens[0].observacao?.idTurma ?? g.idTurma;
      g.subtitulo = g.idTurma ? this.nomesTurmas.get(g.idTurma) ?? '' : '';
      g.pendentes = g.itens.filter(i => i.status !== 'CONCLUIDA').length;
      g.porStatus = ORDEM_STATUS
        .map(status => ({ status, total: g.itens.filter(i => i.status === status).length }))
        .filter(s => s.total > 0);
    }
    // Primeiro quem tem algo pendente; depois o registro mais recente.
    this.grupos = grupos.sort((a, b) =>
      Number(b.pendentes > 0) - Number(a.pendentes > 0)
      || b.itens[0].dataIntervencao.localeCompare(a.itens[0].dataIntervencao)
      || a.titulo.localeCompare(b.titulo));
  }

  toggleGrupo(g: GrupoIntervencoes): void {
    this.gruposAbertos[g.chave] = !this.gruposAbertos[g.chave];
  }

  novaParaGrupo(g: GrupoIntervencoes): void {
    this.abrirDialog(g.tipo === 'aluno' ? g.idAluno : undefined, g.tipo === 'turma' ? g.idTurma : undefined);
  }

  resumo(texto: string, limite = 90): string {
    return texto.length > limite ? texto.slice(0, limite).trimEnd() + '…' : texto;
  }

  labelStatusPlural(status: string, total: number): string {
    if (status === 'EM_ANDAMENTO') return 'Em andamento';
    const singular = status === 'ABERTA' ? 'Aberta' : 'Concluída';
    return total === 1 ? singular : singular + 's';
  }

  get totalTexto(): string {
    const n = this.filtradas.length;
    const total = `${n} intervenç${n !== 1 ? 'ões' : 'ão'}`;
    if (!this.mostrarGrupos) return total;
    const alunos = this.grupos.filter(g => g.tipo === 'aluno').length;
    return `${total} · ${alunos} aluno${alunos !== 1 ? 's' : ''}`;
  }

  onFiltroStatus(valor: string): void {
    this.filtroStatus = valor;
    this.aplicarFiltro();
  }

  abrirDialog(idAluno?: number, idTurma?: number, idObservacao?: number): void {
    const ref = this.dialog.open(IntervencaoDialogComponent, {
      width: '560px',
      data: { idInstituicao: this.idInstituicao, idUsuario: this.idUsuario, idAluno, idTurma, idObservacao }
    });
    ref.afterClosed().subscribe(criada => {
      if (criada) this.carregar();
    });
  }

  vencida(item: IntervencaoCard): boolean {
    return prazoVencido(item, hojeIso());
  }

  labelResultado(resultado: ResultadoIntervencao): string {
    return RESULTADOS[resultado].toLowerCase();
  }

  concluir(item: IntervencaoCard): void {
    this.perguntar<ResultadoIntervencao>('concluir', item)
      .subscribe(resultado => { if (resultado) this.atualizarStatus(item, 'CONCLUIDA', resultado); });
  }

  mudarPrazo(item: IntervencaoCard): void {
    this.perguntar<string>('prazo', item).subscribe(prazo => {
      if (!prazo) return;
      this.intervencaoService.atualizarPrazo(item.id, prazo).subscribe({
        next: () => {
          this.snack.open('Prazo atualizado!', '', { duration: 3000 });
          this.carregar();
        },
        error: () => this.snack.open('Erro ao atualizar o prazo.', 'Fechar', { duration: 4000 })
      });
    });
  }

  private perguntar<T>(acao: IntervencaoAcaoData['acao'], item: IntervencaoCard) {
    return this.dialog.open<IntervencaoAcaoDialogComponent, IntervencaoAcaoData, T>(IntervencaoAcaoDialogComponent, {
      width: '360px',
      data: { acao, prazo: item.prazo, dataIntervencao: item.dataIntervencao }
    }).afterClosed();
  }

  atualizarStatus(item: IntervencaoCard, novoStatus: StatusIntervencao, resultado?: ResultadoIntervencao): void {
    const dataConclusao = novoStatus === 'CONCLUIDA'
      ? hojeIso()
      : undefined;
    this.intervencaoService.atualizarStatus(item.id, { status: novoStatus, dataConclusao, resultado }).subscribe({
      next: () => {
        this.snack.open('Status atualizado!', '', { duration: 3000 });
        this.carregar();
      },
      error: () => this.snack.open('Erro ao atualizar status.', 'Fechar', { duration: 4000 })
    });
  }

  excluirIntervencao(item: IntervencaoCard): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      width: '360px',
      data: {
        titulo: 'Excluir intervenção',
        mensagem: 'Essa ação não pode ser desfeita. Deseja continuar?',
        labelConfirmar: 'Excluir'
      }
    });
    ref.afterClosed().subscribe(confirmado => {
      if (!confirmado) return;
      this.intervencaoService.excluir(item.id).subscribe({
        next: () => {
          this.snack.open('Intervenção excluída.', '', { duration: 3000 });
          this.carregar();
        },
        error: () => this.snack.open('Erro ao excluir.', 'Fechar', { duration: 4000 })
      });
    });
  }

  labelTipo(tipo: string): string {
    return tipo === 'IMEDIATA' ? 'Imediata' : 'Planejada';
  }

  labelStatus(status: string): string {
    const m: Record<string, string> = {
      ABERTA: 'Aberta', EM_ANDAMENTO: 'Em andamento', CONCLUIDA: 'Concluída'
    };
    return m[status] ?? status;
  }

  classeStatus(status: string): string {
    return status === 'ABERTA' ? 'status-aberta'
      : status === 'EM_ANDAMENTO' ? 'status-andamento'
      : 'status-concluida';
  }

  /** "Ana Beatriz", "Ana e Bruno" ou "Turma toda" — de quem é a intervenção. */
  sobreQuem(item: IntervencaoCard): string {
    const obs = item.observacao;
    if (!obs) return '';
    if (obs.escopo === 'TURMA') return 'Turma toda';
    const nomes = obs.sujeitos.map(s => s.nomeAluno).filter(n => !!n);
    return nomes.join(', ');
  }

  formatarData(iso: string): string {
    return formatarDataBr(iso);
  }

  formatarDataHora(iso: string): string {
    return new Date(iso).toLocaleString('pt-BR', {
      day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
    });
  }

  toggleComentarios(item: IntervencaoCard): void {
    this.comentariosAbertos[item.id] = !this.comentariosAbertos[item.id];
    if (this.comentariosAbertos[item.id] && !this.comentariosMap[item.id]) {
      this.carregarComentarios(item.id);
    }
  }

  carregarComentarios(id: number): void {
    this.comentariosCarregando[id] = true;
    this.comentarioService.listarPorIntervencao(id).subscribe({
      next: lista => { this.comentariosMap[id] = lista; this.comentariosCarregando[id] = false; },
      error: () => { this.comentariosCarregando[id] = false; }
    });
  }

  contarComentarios(id: number): number {
    return (this.comentariosMap[id] ?? []).length;
  }

  adicionarComentario(item: IntervencaoCard, input: HTMLTextAreaElement): void {
    const texto = input.value.trim();
    if (!texto) return;
    this.enviandoComentario[item.id] = true;
    this.comentarioService.criar({
      idInstituicao: this.idInstituicao,
      idUsuario: this.idUsuario,
      idIntervencao: item.id,
      texto
    }).subscribe({
      next: novo => {
        this.comentariosMap[item.id] = [...(this.comentariosMap[item.id] ?? []), novo];
        input.value = '';
        this.enviandoComentario[item.id] = false;
      },
      error: () => { this.enviandoComentario[item.id] = false; }
    });
  }
}
