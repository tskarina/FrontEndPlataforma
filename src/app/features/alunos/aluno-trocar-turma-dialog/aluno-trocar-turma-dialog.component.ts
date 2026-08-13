import { Component, Inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AlunoService } from '../../../core/services/aluno.service';
import { AlunoResponse } from '../../../core/models/aluno.model';
import { TurmaResponse } from '../../../core/models/turma.model';

@Component({
  selector: 'app-aluno-trocar-turma-dialog',
  standalone: false,
  templateUrl: './aluno-trocar-turma-dialog.component.html',
})
export class AlunoTrocarTurmaDialogComponent {
  form: FormGroup;
  salvando = false;

  constructor(
    private fb: FormBuilder,
    private alunoService: AlunoService,
    private snack: MatSnackBar,
    private dialogRef: MatDialogRef<AlunoTrocarTurmaDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: {
      aluno: AlunoResponse;
      turmas: TurmaResponse[];
      idInstituicao: number;
    }
  ) {
    this.form = this.fb.group({
      idTurma: [null, Validators.required]
    });
  }

  get turmasDisponiveis(): TurmaResponse[] {
    return this.data.turmas.filter(t => t.id !== this.data.aluno.idTurma);
  }

  salvar(): void {
    if (this.form.invalid) return;
    this.salvando = true;
    const { idTurma } = this.form.value;
    this.alunoService.mudarTurma(this.data.aluno.id, idTurma).subscribe({
      next: () => {
        this.snack.open('Turma alterada com sucesso!', '', { duration: 3000 });
        this.dialogRef.close(true);
      },
      error: () => {
        this.snack.open('Erro ao alterar turma.', 'Fechar', { duration: 4000 });
        this.salvando = false;
      }
    });
  }
}
