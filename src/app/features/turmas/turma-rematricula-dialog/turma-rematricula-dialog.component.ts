import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AlunoService } from '../../../core/services/aluno.service';
import { AlunoResponse } from '../../../core/models/aluno.model';
import { TurmaResponse } from '../../../core/models/turma.model';
import { concat, from, toArray } from 'rxjs';
import { mergeMap } from 'rxjs/operators';

export interface RematriculaDialogData {
  turmas: TurmaResponse[];
  idInstituicao: number;
}

@Component({
  selector: 'app-turma-rematricula-dialog',
  standalone: false,
  templateUrl: './turma-rematricula-dialog.component.html',
  styleUrl: './turma-rematricula-dialog.component.scss',
})
export class TurmaRematriculaDialogComponent implements OnInit {
  turmas: TurmaResponse[];
  idInstituicao: number;

  turmaOrigemId: number | null = null;
  turmaDestinoId: number | null = null;
  alunosDaOrigem: AlunoResponse[] = [];
  carregandoAlunos = false;
  promovendo = false;
  progresso = 0;

  constructor(
    @Inject(MAT_DIALOG_DATA) data: RematriculaDialogData,
    private dialogRef: MatDialogRef<TurmaRematriculaDialogComponent>,
    private alunoService: AlunoService,
    private snack: MatSnackBar,
  ) {
    this.turmas = data.turmas;
    this.idInstituicao = data.idInstituicao;
  }

  ngOnInit(): void {}

  get turmasDestino(): TurmaResponse[] {
    return this.turmas.filter(t => t.id !== this.turmaOrigemId);
  }

  get podePromover(): boolean {
    return !!(this.turmaOrigemId && this.turmaDestinoId && this.alunosDaOrigem.length > 0 && !this.promovendo);
  }

  get nomeOrigem(): string {
    return this.turmas.find(t => t.id === this.turmaOrigemId)?.nomeTurma ?? '';
  }

  get nomeDestino(): string {
    return this.turmas.find(t => t.id === this.turmaDestinoId)?.nomeTurma ?? '';
  }

  onOrigemChange(): void {
    this.alunosDaOrigem = [];
    this.turmaDestinoId = null;
    if (!this.turmaOrigemId) return;
    this.carregandoAlunos = true;
    this.alunoService.listarPorTurma(this.turmaOrigemId).subscribe({
      next: alunos => {
        this.alunosDaOrigem = alunos.filter(a => a.statusAluno === 'ATIVO');
        this.carregandoAlunos = false;
      },
      error: () => { this.carregandoAlunos = false; }
    });
  }

  promover(): void {
    if (!this.podePromover || !this.turmaDestinoId) return;
    this.promovendo = true;
    this.progresso = 0;
    const total = this.alunosDaOrigem.length;
    const destino = this.turmaDestinoId;
    let concluidos = 0;

    from(this.alunosDaOrigem).pipe(
      mergeMap(aluno =>
        this.alunoService.mudarTurma(aluno.id, destino), 3
      ),
      toArray(),
    ).subscribe({
      next: () => {
        this.progresso = 100;
        this.snack.open(`${total} aluno(s) movido(s) para ${this.nomeDestino}.`, '', { duration: 4000 });
        this.dialogRef.close(true);
      },
      error: () => {
        this.snack.open('Erro ao promover alguns alunos.', 'Fechar', { duration: 5000 });
        this.promovendo = false;
      }
    });

    // progresso visual aproximado
    const intervalo = setInterval(() => {
      if (this.progresso < 90) this.progresso += 10;
      else clearInterval(intervalo);
    }, 200);
  }

  cancelar(): void {
    this.dialogRef.close(false);
  }
}
