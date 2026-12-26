import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subscription } from 'rxjs';
import { AcaoConselho, Conselho, ConselhoService, LinhaConselho } from '../../../core/services/conselho.service';
import { RESULTADOS } from '../../../core/models/intervencao.model';
import { APARENCIA, ORDEM } from '../../../shared/components/anel-acompanhamento/anel-acompanhamento.component';
import { formatarDataBr } from '../../../shared/utils/datas';
import { salvarArquivo, slugArquivo } from '../../../shared/utils/download';
import { labelSerie } from '../../../shared/utils/rotulos';

/** Conselho de classe da turma, por bimestre. Só orientação, coordenação e direção. */
@Component({
  selector: 'app-turma-conselho',
  standalone: false,
  templateUrl: './turma-conselho.component.html',
  styleUrl: './turma-conselho.component.scss',
})
export class TurmaConselhoComponent implements OnInit, OnDestroy {
  readonly bimestres = [1, 2, 3, 4];
  readonly labelSerie = labelSerie;
  readonly dataBr = formatarDataBr;

  conselho: Conselho | null = null;
  paraDiscutir: LinhaConselho[] = [];
  demais: LinhaConselho[] = [];
  bimestre?: number;
  carregando = true;
  erro = false;
  salvando = false;
  baixando = false;

  /** Um encaminhamento por vez. */
  editando: number | null = null;
  texto = '';
  private textoSalvo = '';
  mudandoFim = false;
  novoFim = '';

  private idTurma!: number;
  private busca?: Subscription;

  constructor(
    private conselhoService: ConselhoService,
    private route: ActivatedRoute,
    private router: Router,
    private snack: MatSnackBar,
  ) {}

  ngOnInit(): void {
    this.idTurma = Number(this.route.snapshot.paramMap.get('id'));
    this.bimestre = Number(this.route.snapshot.queryParamMap.get('bimestre')) || undefined;
    this.carregar();
  }

  ngOnDestroy(): void {
    this.busca?.unsubscribe();
  }

  /** Usado também ao sair da tela, para não perder um texto sem salvar. */
  podeSair(): boolean {
    return this.editando === null || this.texto.trim() === this.textoSalvo
      || confirm('O encaminhamento que você está escrevendo ainda não foi salvo. Descartar?');
  }

  voltar(): void {
    this.router.navigate(['/turmas']);
  }

  trocar(bimestre: number): void {
    if (bimestre === this.bimestre || !this.podeSair()) return;
    this.bimestre = bimestre;
    this.router.navigate([], { queryParams: { bimestre }, replaceUrl: true });
    this.carregar();
  }

  carregar(): void {
    this.busca?.unsubscribe();
    this.fecharEdicoes();
    this.conselho = null;
    this.erro = false;
    this.carregando = true;
    this.busca = this.conselhoService.buscar(this.idTurma, this.bimestre).subscribe({
      next: c => { this.mostrar(c); this.carregando = false; },
      error: () => { this.erro = true; this.carregando = false; },
    });
  }

  editar(l: LinhaConselho): void {
    if (!this.podeSair()) return;
    this.editando = l.idAluno;
    this.texto = this.textoSalvo = l.encaminhamento ?? '';
  }

  cancelar(): void {
    this.editando = null;
  }

  salvar(l: LinhaConselho): void {
    this.gravar(this.conselhoService.encaminhar(this.idTurma, this.bimestre!, l.idAluno, this.texto),
      'Encaminhamento salvo!', 'Erro ao salvar o encaminhamento.');
  }

  abrirFim(): void {
    this.novoFim = this.conselho!.fim;
    this.mudandoFim = true;
  }

  salvarFim(): void {
    if (!this.podeSair()) return;
    this.gravar(this.conselhoService.mudarFim(this.idTurma, this.bimestre!, this.novoFim),
      'Período atualizado para todas as turmas do ano.', 'Não foi possível mudar o período.');
  }

  baixarPdf(): void {
    this.baixando = true;
    this.conselhoService.pdf(this.idTurma, this.bimestre!).subscribe({
      next: blob => {
        salvarArquivo(blob, `conselho-${slugArquivo(this.conselho!.nomeTurma)}-${this.bimestre}-bimestre.pdf`);
        this.baixando = false;
      },
      error: () => {
        this.baixando = false;
        this.snack.open('Não foi possível gerar o PDF.', 'Fechar', { duration: 4000 });
      },
    });
  }

  rotulo(l: LinhaConselho): string {
    return APARENCIA[l.situacao].rotulo;
  }

  situacaoDaAcao(a: AcaoConselho): string {
    if (a.resultado) return RESULTADOS[a.resultado];
    const status = { ABERTA: 'Aberta', EM_ANDAMENTO: 'Em andamento', CONCLUIDA: 'Concluída' }[a.status];
    return a.prazo && a.status !== 'CONCLUIDA' ? `${status}, prazo ${formatarDataBr(a.prazo)}` : status;
  }

  porAluno(_: number, l: LinhaConselho): number {
    return l.idAluno;
  }

  private gravar(pedido: ReturnType<ConselhoService['encaminhar']>, sucesso: string, falha: string): void {
    this.salvando = true;
    pedido.subscribe({
      next: c => {
        this.salvando = false;
        this.fecharEdicoes();
        this.mostrar(c);
        this.snack.open(sucesso, '', { duration: 3000 });
      },
      error: e => {
        this.salvando = false;
        this.snack.open(e.status === 400 && e.error?.mensagem || falha, 'Fechar', { duration: 5000 });
      },
    });
  }

  private mostrar(c: Conselho): void {
    this.conselho = c;
    this.bimestre = c.bimestre;
    const pede = (l: LinhaConselho) => ORDEM.indexOf(l.situacao) >= ORDEM.indexOf('AMARELO')
      || l.feito.length > 0 || !!l.encaminhamento;
    this.paraDiscutir = c.alunos.filter(pede);
    this.demais = c.alunos.filter(l => !pede(l));
  }

  private fecharEdicoes(): void {
    this.editando = null;
    this.mudandoFim = false;
  }
}
