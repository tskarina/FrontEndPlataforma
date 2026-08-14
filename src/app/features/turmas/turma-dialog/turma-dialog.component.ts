import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TurmaService } from '../../../core/services/turma.service';
import { AnoLetivoService } from '../../../core/services/ano-letivo.service';
import { AnoLetivoResponse } from '../../../core/models/ano-letivo.model';
import { SERIES_ESCOLARES, TURNOS_ESCOLARES } from '../../../core/models/turma.model';

export interface TurmaDialogData {
  idInstituicao: number;
}

@Component({
  selector: 'app-turma-dialog',
  standalone: false,
  templateUrl: './turma-dialog.component.html',
  styleUrl: './turma-dialog.component.scss',
})
export class TurmaDialogComponent implements OnInit {
  form: FormGroup;
  anosLetivos: AnoLetivoResponse[] = [];
  series = SERIES_ESCOLARES;
  turnos = TURNOS_ESCOLARES;
  carregandoAnos = true;
  salvando = false;

  constructor(
    @Inject(MAT_DIALOG_DATA) private data: TurmaDialogData,
    private dialogRef: MatDialogRef<TurmaDialogComponent>,
    private fb: FormBuilder,
    private turmaService: TurmaService,
    private anoLetivoService: AnoLetivoService,
    private snack: MatSnackBar,
  ) {
    this.form = this.fb.group({
      nomeTurma:        ['', Validators.required],
      idAnoLetivo:      [null, Validators.required],
      serie:            [null, Validators.required],
      turno:            [null, Validators.required],
      capacidadeMaxima: [null, [Validators.min(1), Validators.max(60)]],
    });
  }

  ngOnInit(): void {
    this.anoLetivoService.listar(this.data.idInstituicao).subscribe({
      next: anos => {
        this.anosLetivos = anos;
        if (anos.length === 1) this.form.patchValue({ idAnoLetivo: anos[0].id });
        this.carregandoAnos = false;
      },
      error: () => { this.carregandoAnos = false; }
    });
  }

  salvar(): void {
    if (this.form.invalid) return;
    this.salvando = true;
    const payload = { ...this.form.value, idInstituicao: this.data.idInstituicao };
    this.turmaService.criar(payload).subscribe({
      next: turma => {
        this.snack.open(`Turma "${turma.nomeTurma}" criada com sucesso.`, '', { duration: 3000 });
        this.dialogRef.close(turma);
      },
      error: () => {
        this.snack.open('Erro ao criar turma.', 'Fechar', { duration: 4000 });
        this.salvando = false;
      }
    });
  }

  cancelar(): void {
    this.dialogRef.close();
  }
}
