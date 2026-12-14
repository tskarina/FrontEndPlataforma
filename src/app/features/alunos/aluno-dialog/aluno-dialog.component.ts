import { dataLocal, isoLocal } from '../../../shared/utils/datas';
import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AlunoService } from '../../../core/services/aluno.service';
import { TurmaService } from '../../../core/services/turma.service';
import { AlunoResponse } from '../../../core/models/aluno.model';
import { TurmaResponse } from '../../../core/models/turma.model';

export interface AlunoDialogData {
  idInstituicao: number;
  aluno?: AlunoResponse;
}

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
  modoEdicao: boolean;

  constructor(
    private fb: FormBuilder,
    private alunoService: AlunoService,
    private turmaService: TurmaService,
    private snack: MatSnackBar,
    private dialogRef: MatDialogRef<AlunoDialogComponent>,
    @Inject(MAT_DIALOG_DATA) private data: AlunoDialogData
  ) {
    this.modoEdicao = !!data.aluno;
    const a = data.aluno;
    this.form = this.fb.group({
      nomeAluno:           [a?.nomeAluno ?? '',    [Validators.required, Validators.minLength(3)]],
      matriculaAluno:      [a?.matriculaAluno ?? '', Validators.required],
      idTurma:             [a?.idTurma ?? null,    this.modoEdicao ? [] : Validators.required],
      dataNascimentoAluno: [a?.dataNascimentoAluno ?? null],
      nomeResponsavel:     [a?.nomeResponsavel ?? null],
      telefoneResponsavel: [a?.telefoneResponsavel ?? null],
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
    const { nomeAluno, matriculaAluno, idTurma, dataNascimentoAluno, nomeResponsavel, telefoneResponsavel } = this.form.value;
    const dataNasc = dataNascimentoAluno
      ? isoLocal(dataNascimentoAluno instanceof Date ? dataNascimentoAluno : dataLocal(dataNascimentoAluno)!)
      : undefined;

    if (this.modoEdicao) {
      this.alunoService.atualizar(this.data.aluno!.id, { nomeAluno, matriculaAluno, dataNascimentoAluno: dataNasc, nomeResponsavel, telefoneResponsavel }).subscribe({
        next: () => {
          this.snack.open('Dados atualizados!', '', { duration: 3000 });
          this.dialogRef.close(true);
        },
        error: () => {
          this.snack.open('Erro ao atualizar aluno.', 'Fechar', { duration: 4000 });
          this.salvando = false;
        }
      });
    } else {
      const payload = { idInstituicao: this.data.idInstituicao, nomeAluno, matriculaAluno, idTurma, dataNascimentoAluno: dataNasc, nomeResponsavel, telefoneResponsavel };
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
}
