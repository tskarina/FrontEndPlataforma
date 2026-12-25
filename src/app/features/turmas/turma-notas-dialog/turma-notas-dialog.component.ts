import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { DisciplinaNota, NotaAluno, NotaService } from '../../../core/services/nota.service';

export interface TurmaNotasDialogData {
  idTurma: number;
  nomeTurma: string;
}

@Component({
  selector: 'app-turma-notas-dialog',
  standalone: false,
  templateUrl: './turma-notas-dialog.component.html',
  styleUrls: ['./turma-notas-dialog.component.scss'],
})
export class TurmaNotasDialogComponent implements OnInit {
  disciplinas: DisciplinaNota[] = [];
  idDisciplina: number | null = null;
  bimestre = bimestreAtual();
  alunos: NotaAluno[] = [];
  carregando = true;
  salvando = false;

  constructor(
    private notaService: NotaService,
    private snack: MatSnackBar,
    private dialogRef: MatDialogRef<TurmaNotasDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: TurmaNotasDialogData,
  ) {}

  ngOnInit(): void {
    this.notaService.disciplinas(this.data.idTurma).subscribe({
      next: lista => {
        this.disciplinas = lista;
        this.idDisciplina = lista[0]?.id ?? null;
        this.carregar();
      },
      error: () => this.falhar('Erro ao carregar as disciplinas.'),
    });
  }

  get podeEditar(): boolean {
    return !!this.disciplinas.find(d => d.id === this.idDisciplina)?.podeEditar;
  }

  get temInvalida(): boolean {
    return this.alunos.some(a => a.valor != null && (a.valor < 0 || a.valor > 10));
  }

  carregar(): void {
    this.alunos = [];
    if (this.idDisciplina === null) {
      this.carregando = false;
      return;
    }
    this.carregando = true;
    this.notaService.listar(this.data.idTurma, this.idDisciplina, this.bimestre).subscribe({
      next: lista => { this.alunos = lista; this.carregando = false; },
      error: () => this.falhar('Erro ao carregar as notas.'),
    });
  }

  salvar(): void {
    if (this.idDisciplina === null || this.temInvalida) return;
    this.salvando = true;
    // uma casa decimal; campo vazio apaga a nota
    const notas = this.alunos.map(a => ({
      idAluno: a.idAluno,
      valor: a.valor == null ? null : Math.round(a.valor * 10) / 10,
    }));
    this.notaService.lancar(this.data.idTurma, this.idDisciplina, this.bimestre, notas).subscribe({
      next: () => {
        this.snack.open('Notas salvas!', '', { duration: 3000 });
        this.dialogRef.close(true);
      },
      error: () => this.falhar('Erro ao salvar as notas.'),
    });
  }

  private falhar(mensagem: string): void {
    this.carregando = false;
    this.salvando = false;
    this.snack.open(mensagem, 'Fechar', { duration: 4000 });
  }
}

function bimestreAtual(): number {
  const mes = new Date().getMonth() + 1;
  if (mes <= 4) return 1;
  if (mes <= 7) return 2;
  return mes <= 9 ? 3 : 4;
}
