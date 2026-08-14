import { Component, OnInit } from '@angular/core';
import { forkJoin } from 'rxjs';
import { MatDialog } from '@angular/material/dialog';
import { TurmaService } from '../../../core/services/turma.service';
import { AlunoService } from '../../../core/services/aluno.service';
import { AuthService } from '../../../core/services/auth.service';
import { TurmaResponse } from '../../../core/models/turma.model';
import { TurmaRematriculaDialogComponent } from '../turma-rematricula-dialog/turma-rematricula-dialog.component';
import { TurmaAlunosDialogComponent } from '../turma-alunos-dialog/turma-alunos-dialog.component';
import { TurmaDialogComponent } from '../turma-dialog/turma-dialog.component';

interface TurmaCard extends TurmaResponse {
  totalAtivos: number;
  totalTransferidos: number;
  totalInativos: number;
  capacidadeMaxima?: number;
}

@Component({
  selector: 'app-turma-list',
  standalone: false,
  templateUrl: './turma-list.component.html',
  styleUrl: './turma-list.component.scss'
})
export class TurmaListComponent implements OnInit {

  turmas: TurmaCard[] = [];
  carregando = true;

  private readonly turnoLabel: Record<string, string> = {
    MATUTINO:   'Matutino',
    VESPERTINO: 'Vespertino',
    NOTURNO:    'Noturno',
    INTEGRAL:   'Integral',
  };

  private idInstituicao!: number;
  private todasTurmas: TurmaResponse[] = [];

  constructor(
    private turmaService: TurmaService,
    private alunoService: AlunoService,
    private authService: AuthService,
    private dialog: MatDialog,
  ) {}

  get isSecretaria(): boolean {
    return this.authService.getUsuarioLogado()?.role === 'SECRETARIA';
  }

  ngOnInit(): void {
    const usuario = this.authService.getUsuarioLogado();
    if (!usuario) return;
    this.idInstituicao = usuario.idInstituicao;

    forkJoin({
      turmas: this.turmaService.listar(usuario.idInstituicao),
      alunos: this.alunoService.listar(usuario.idInstituicao),
    }).subscribe({
      next: ({ turmas, alunos }) => {
        this.todasTurmas = turmas;
        this.turmas = turmas.map(t => ({
          ...t,
          totalAtivos:       alunos.filter(a => a.idTurma === t.id && a.statusAluno === 'ATIVO').length,
          totalTransferidos: alunos.filter(a => a.idTurma === t.id && a.statusAluno === 'TRANSFERIDO').length,
          totalInativos:     alunos.filter(a => a.idTurma === t.id && a.statusAluno === 'INATIVO').length,
        }));
        this.carregando = false;
      },
      error: () => { this.carregando = false; }
    });
  }

  labelTurno(turno: string): string {
    return this.turnoLabel[turno] ?? turno;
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

  verAlunos(turma: TurmaCard): void {
    this.dialog.open(TurmaAlunosDialogComponent, {
      data: { turma },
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
