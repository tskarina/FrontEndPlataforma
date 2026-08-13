import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AlunoService } from '../../../core/services/aluno.service';
import { TurmaService } from '../../../core/services/turma.service';
import { TurmaResponse } from '../../../core/models/turma.model';

@Component({
  selector: 'app-aluno-dialog',
  standalone: false,
  templateUrl: './aluno-dialog.component.html',
})
export class AlunoDialogComponent implements OnInit {
  form: FormGroup;
  salvando = false;
  turmas: TurmaResponse[] = [];
  carregandoTurmas = true;

  constructor(
    private fb: FormBuilder,
    private alunoService: AlunoService,
    private turmaService: TurmaService,
    private snack: MatSnackBar,
    private dialogRef: MatDialogRef<AlunoDialogComponent>,
    @Inject(MAT_DIALOG_DATA) private data: { idInstituicao: number }
  ) {
    this.form = this.fb.group({
      nomeAluno: ['', [Validators.required, Validators.minLength(3)]],
      matriculaAluno: ['', Validators.required],
      idTurma: [null, Validators.required],
      dataNascimentoAluno: [null]
    });
  }

  ngOnInit(): void {
    this.turmaService.listar(this.data.idInstituicao).subscribe({
      next: (t) => { this.turmas = t; this.carregandoTurmas = false; },
      error: () => { this.carregandoTurmas = false; }
    });
  }

  salvar(): void {
    if (this.form.invalid) return;
    this.salvando = true;
    const { nomeAluno, matriculaAluno, idTurma, dataNascimentoAluno } = this.form.value;
    const payload = {
      idInstituicao: this.data.idInstituicao,
      nomeAluno,
      matriculaAluno,
      idTurma,
      dataNascimentoAluno: dataNascimentoAluno
        ? new Date(dataNascimentoAluno).toISOString().split('T')[0]
        : undefined
    };
    this.alunoService.criar(payload).subscribe({
      next: () => {
        this.snack.open('Aluno cadastrado com sucesso!', '', { duration: 3000 });
        this.dialogRef.close(true);
      },
      error: () => {
        this.snack.open('Erro ao cadastrar aluno.', 'Fechar', { duration: 4000 });
        this.salvando = false;
      }
    });
  }
}
