import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, forkJoin, of, switchMap } from 'rxjs';
import { Atribuicao, Disciplina, EquipeService, MembroEquipe } from '../../../core/services/equipe.service';
import { TurmaService } from '../../../core/services/turma.service';
import { TurmaResponse } from '../../../core/models/turma.model';
import { labelSerie } from '../../../shared/utils/rotulos';

export interface TurmasProfessorData {
  professor: MembroEquipe;
  idInstituicao: number;
}

/**
 * Em quais turmas (e disciplinas) o professor dá aula. É isso que libera para ele os
 * alunos e as observações dessas turmas.
 */
@Component({
  selector: 'app-turmas-professor-dialog',
  standalone: false,
  templateUrl: './turmas-professor-dialog.component.html',
  styleUrl: './turmas-professor-dialog.component.scss'
})
export class TurmasProfessorDialogComponent implements OnInit {

  carregando = true;
  salvando = false;
  erro: string | null = null;
  alterou = false;

  turmas: TurmaResponse[] = [];
  disciplinas: Disciplina[] = [];
  minhas: Atribuicao[] = [];

  idTurma: number | null = null;
  readonly labelSerie = labelSerie;
  nomeDisciplina = '';

  constructor(
    private equipeService: EquipeService,
    private turmaService: TurmaService,
    private dialogRef: MatDialogRef<TurmasProfessorDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: TurmasProfessorData,
  ) {}

  ngOnInit(): void {
    this.carregar();
  }

  get primeiroNome(): string {
    return this.data.professor.nome.split(' ')[0];
  }

  get disciplinasFiltradas(): Disciplina[] {
    const termo = this.nomeDisciplina.trim().toLowerCase();
    return this.disciplinas.filter(d => d.nomeDisciplina.toLowerCase().includes(termo));
  }

  get disciplinaNova(): boolean {
    const termo = this.nomeDisciplina.trim().toLowerCase();
    return !!termo && !this.disciplinas.some(d => d.nomeDisciplina.toLowerCase() === termo);
  }

  nomeTurma(id: number): string {
    const t = this.turmas.find(x => x.id === id);
    return t ? `${t.nomeTurma} · ${labelSerie(t.serie)}` : `Turma ${id}`;
  }

  nomeDisciplinaPorId(id: number): string {
    return this.disciplinas.find(d => d.id === id)?.nomeDisciplina ?? '—';
  }

  adicionar(): void {
    const nome = this.nomeDisciplina.trim();
    if (!this.idTurma || !nome) {
      this.erro = 'Escolha a turma e a disciplina.';
      return;
    }
    this.salvando = true;
    this.erro = null;
    const existente = this.disciplinas.find(d => d.nomeDisciplina.toLowerCase() === nome.toLowerCase());
    const disciplina$: Observable<Disciplina> = existente
      ? of(existente)
      : this.equipeService.criarDisciplina(this.data.idInstituicao, nome);

    disciplina$.pipe(
      switchMap(d => this.equipeService.atribuir({
        idInstituicao: this.data.idInstituicao,
        idUsuario: this.data.professor.id,
        idTurma: this.idTurma!,
        idDisciplina: d.id,
      }))
    ).subscribe({
      next: () => {
        this.salvando = false;
        this.alterou = true;
        this.idTurma = null;
        this.nomeDisciplina = '';
        this.carregar();
      },
      error: (err: HttpErrorResponse) => {
        this.salvando = false;
        this.erro = err.status === 409
          ? 'Essa turma já tem um professor nessa disciplina. Retire a outra pessoa primeiro, se for uma troca.'
          : err.error?.mensagem ?? 'Não foi possível liberar a turma.';
        this.carregar();
      }
    });
  }

  retirar(a: Atribuicao): void {
    this.equipeService.encerrarAtribuicao(a.id).subscribe({
      next: () => {
        this.alterou = true;
        this.carregar();
      },
      error: (err: HttpErrorResponse) => this.erro = err.error?.mensagem ?? 'Não foi possível retirar a turma.'
    });
  }

  fechar(): void {
    this.dialogRef.close(this.alterou);
  }

  private carregar(): void {
    forkJoin({
      turmas: this.turmaService.listar(this.data.idInstituicao),
      disciplinas: this.equipeService.listarDisciplinas(this.data.idInstituicao),
      atribuicoes: this.equipeService.listarAtribuicoes(this.data.idInstituicao),
    }).subscribe({
      next: ({ turmas, disciplinas, atribuicoes }) => {
        this.turmas = [...turmas].sort((a, b) => a.nomeTurma.localeCompare(b.nomeTurma));
        this.disciplinas = [...disciplinas].sort((a, b) => a.nomeDisciplina.localeCompare(b.nomeDisciplina));
        const ativas = atribuicoes.filter(a => a.status === 'ATIVA');
        this.minhas = ativas.filter(a => a.idUsuario === this.data.professor.id);
        this.carregando = false;
      },
      error: () => {
        this.carregando = false;
        this.erro = 'Não foi possível carregar as turmas.';
      }
    });
  }
}
