import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';
import { AlunoService } from '../../../core/services/aluno.service';
import { AlunoResponse } from '../../../core/models/aluno.model';
import { TurmaResponse } from '../../../core/models/turma.model';

export interface TurmaAlunosData {
  turma: TurmaResponse;
}

@Component({
  selector: 'app-turma-alunos-dialog',
  standalone: false,
  templateUrl: './turma-alunos-dialog.component.html',
  styleUrl: './turma-alunos-dialog.component.scss',
})
export class TurmaAlunosDialogComponent implements OnInit {
  turma: TurmaResponse;
  alunos: AlunoResponse[] = [];
  carregando = true;
  busca = '';

  constructor(
    @Inject(MAT_DIALOG_DATA) data: TurmaAlunosData,
    private alunoService: AlunoService,
  ) {
    this.turma = data.turma;
  }

  ngOnInit(): void {
    this.alunoService.listarPorTurma(this.turma.id).subscribe({
      next: alunos => { this.alunos = alunos; this.carregando = false; },
      error: () => { this.carregando = false; }
    });
  }

  get filtrados(): AlunoResponse[] {
    if (!this.busca.trim()) return this.alunos;
    const t = this.busca.toLowerCase();
    return this.alunos.filter(a =>
      a.nomeAluno.toLowerCase().includes(t) || a.matriculaAluno.toLowerCase().includes(t)
    );
  }

  statusLabel(s: string): string {
    if (s === 'ATIVO') return 'Ativo';
    if (s === 'TRANSFERIDO') return 'Transferido';
    return 'Inativo';
  }

  calcularIdade(data?: string): string {
    if (!data) return '';
    const anos = Math.floor((Date.now() - new Date(data).getTime()) / (365.25 * 24 * 60 * 60 * 1000));
    return `${anos} anos`;
  }
}
