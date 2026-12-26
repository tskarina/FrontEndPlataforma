import { labelSerie } from '../../../shared/utils/rotulos';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TurmaService } from '../../../core/services/turma.service';
import { AlunoService } from '../../../core/services/aluno.service';
import { AuthService } from '../../../core/services/auth.service';
import { ObservacaoService } from '../../../core/services/observacao.service';
import { IntervencaoService } from '../../../core/services/intervencao.service';
import { TURNOS_ESCOLARES, TurmaResponse } from '../../../core/models/turma.model';
import { TurmaRematriculaDialogComponent } from '../turma-rematricula-dialog/turma-rematricula-dialog.component';
import { TurmaAlunosDialogComponent } from '../turma-alunos-dialog/turma-alunos-dialog.component';
import { TurmaDialogComponent } from '../turma-dialog/turma-dialog.component';
import { salvarArquivo, slugArquivo } from '../../../shared/utils/download';

interface TurmaCard extends TurmaResponse {
  totalAtivos: number;
  totalTransferidos: number;
  totalInativos: number;
  capacidadeMaxima?: number;
  intervAbertas: number;
}

import { PAPEIS_CONSELHO } from '../../../core/guards/conselho.guard';
import { TurmaNotasDialogComponent } from '../turma-notas-dialog/turma-notas-dialog.component';

import { TurmaChamadaDialogComponent } from '../turma-chamada-dialog/turma-chamada-dialog.component';

import { TurmaMapaDialogComponent } from '../turma-mapa-dialog/turma-mapa-dialog.component';

@Component({
  selector: 'app-turma-list',
  standalone: false,
  templateUrl: './turma-list.component.html',
  styleUrl: './turma-list.component.scss'
})
export class TurmaListComponent implements OnInit {

  readonly labelSerie = labelSerie;

  turmas: TurmaCard[] = [];
  carregando = true;
  baixandoRelatorio: Record<number, boolean> = {};

  private idInstituicao!: number;
  private todasTurmas: TurmaResponse[] = [];

  constructor(
    private turmaService: TurmaService,
    private alunoService: AlunoService,
    private authService: AuthService,
    private observacaoService: ObservacaoService,
    private intervencaoService: IntervencaoService,
    private dialog: MatDialog,
    private snack: MatSnackBar,
    private route: ActivatedRoute,
    private router: Router,
  ) {}

  /** Educação infantil não usa notas. */
  usaNotas(t: { serie: string }): boolean {
    return !['BERCARIO', 'MATERNAL_I', 'MATERNAL_II', 'JARDIM_I', 'JARDIM_II'].includes(t.serie);
  }

  abrirMapa(t: { id: number; nomeTurma: string }, evento: Event): void {
    evento.stopPropagation();
    this.dialog.open(TurmaMapaDialogComponent, {
      data: { idTurma: t.id, nomeTurma: t.nomeTurma },
      width: '480px',
      maxWidth: '95vw',
    });
  }

  abrirChamada(t: { id: number; nomeTurma: string }, evento: Event): void {
    evento.stopPropagation();
    this.dialog.open(TurmaChamadaDialogComponent, {
      data: { idTurma: t.id, nomeTurma: t.nomeTurma, podeJustificar: !this.isProfessor },
      width: '480px',
      maxWidth: '95vw',
    });
  }

  abrirNotas(t: { id: number; nomeTurma: string }, evento: Event): void {
    evento.stopPropagation();
    this.dialog.open(TurmaNotasDialogComponent, {
      data: { idTurma: t.id, nomeTurma: t.nomeTurma },
      width: '480px',
      maxWidth: '95vw',
    });
  }

  get veConselho(): boolean {
    return PAPEIS_CONSELHO.includes(this.authService.getUsuarioLogado()?.role ?? '');
  }

  get isSecretaria(): boolean {
    return this.authService.getUsuarioLogado()?.role === 'SECRETARIA';
  }

  ngOnInit(): void {
    const usuario = this.authService.getUsuarioLogado();
    if (!usuario) return;
    this.idInstituicao = usuario.idInstituicao;

    // Atalho dos "Primeiros passos": /turmas?novo=true abre o formulário de nova turma.
    if (this.route.snapshot.queryParamMap.get('novo') === 'true') {
      this.router.navigate([], { queryParams: {}, replaceUrl: true });
      setTimeout(() => this.abrirNovaTurma(), 300);
    }

    forkJoin({
      turmas:       this.turmaService.listar(usuario.idInstituicao),
      alunos:       this.alunoService.listar(usuario.idInstituicao),
      observacoes:  this.observacaoService.listar(usuario.idInstituicao),
      intervencoes: this.intervencaoService.listar(usuario.idInstituicao),
    }).subscribe({
      next: ({ turmas, alunos, observacoes, intervencoes }) => {
        this.todasTurmas = turmas;

        // Mapa idObservacao → idTurma para cruzar intervenções
        const obsParaTurma = new Map<number, number>(observacoes.map(o => [o.id, o.idTurma]));

        this.turmas = turmas.map(t => ({
          ...t,
          totalAtivos:       alunos.filter(a => a.idTurma === t.id && a.statusAluno === 'ATIVO').length,
          totalTransferidos: alunos.filter(a => a.idTurma === t.id && a.statusAluno === 'TRANSFERIDO').length,
          totalInativos:     alunos.filter(a => a.idTurma === t.id && a.statusAluno === 'INATIVO').length,
          intervAbertas:     intervencoes.filter(i => i.status === 'ABERTA' && obsParaTurma.get(i.idObservacao) === t.id).length,
        }));
        this.carregando = false;
      },
      error: () => { this.carregando = false; }
    });
  }

  labelTurno(turno: string): string {
    return TURNOS_ESCOLARES.find(t => t.valor === turno)?.label ?? turno;
  }

  ocupacaoPct(t: TurmaCard): number {
    if (!t.capacidadeMaxima) return 0;
    return Math.min(100, Math.round((t.totalAtivos / t.capacidadeMaxima) * 100));
  }

  iniciais(nome: string): string {
    return nome.trim().substring(0, 2).toUpperCase();
  }

  abrirRematricula(): void {
    const ref = this.dialog.open(TurmaRematriculaDialogComponent, {
      data: { turmas: this.todasTurmas, idInstituicao: this.idInstituicao },
      width: '480px',
    });
    ref.afterClosed().subscribe(ok => {
      if (ok) this.ngOnInit();
    });
  }

  get isProfessor(): boolean {
    return this.authService.getUsuarioLogado()?.role === 'PROFESSOR';
  }

  get isOrientador(): boolean {
    return this.authService.getUsuarioLogado()?.role === 'ORIENTADOR';
  }

  get isCoordenador(): boolean {
    return this.authService.getUsuarioLogado()?.role === 'COORDENADOR';
  }

  baixarRelatorioPdf(turma: TurmaCard, evento: Event): void {
    evento.stopPropagation();
    this.baixandoRelatorio[turma.id] = true;
    this.turmaService.baixarRelatorioPdf(turma.id).subscribe({
      next: (blob) => {
        salvarArquivo(blob, `relatorio-${slugArquivo(turma.nomeTurma)}.pdf`);
        this.baixandoRelatorio[turma.id] = false;
      },
      error: () => {
        this.baixandoRelatorio[turma.id] = false;
        this.snack.open('Não foi possível gerar o relatório da turma.', 'Fechar', { duration: 4000 });
      }
    });
  }

  verAlunos(turma: TurmaCard): void {
    const usuario = this.authService.getUsuarioLogado();
    this.dialog.open(TurmaAlunosDialogComponent, {
      data: {
        turma,
        isProfessor: this.isProfessor,
        isCoordenador: this.isCoordenador,
        idInstituicao: usuario?.idInstituicao,
        idUsuario: usuario?.idUsuario,
      },
      width: '520px',
      maxHeight: '80vh',
    });
  }

  abrirNovaTurma(): void {
    const ref = this.dialog.open(TurmaDialogComponent, {
      data: { idInstituicao: this.idInstituicao },
      width: '480px',
    });
    ref.afterClosed().subscribe(criada => {
      if (criada) this.ngOnInit();
    });
  }
}
