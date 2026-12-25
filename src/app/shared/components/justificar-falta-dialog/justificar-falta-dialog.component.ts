import { CommonModule } from '@angular/common';
import { Component, Inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { FrequenciaService } from '../../../core/services/frequencia.service';
import { formatarDataBr } from '../../utils/datas';

export interface JustificarFaltaData {
  idAluno: number;
  nomeAluno: string;
  falta: { id: number; data: string; justificada: boolean; motivo?: string };
}

/** Justifica uma falta, muda o motivo ou desfaz. Fecha com true quando algo mudou. */
@Component({
  selector: 'app-justificar-falta-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule, MatButtonModule, MatDialogModule, MatFormFieldModule, MatInputModule],
  template: `
    <h2 mat-dialog-title>{{ data.falta.justificada ? 'Falta justificada' : 'Justificar falta' }}</h2>
    <mat-dialog-content>
      <p>{{ data.nomeAluno }} · {{ dia }}</p>
      <mat-form-field appearance="outline" subscriptSizing="dynamic">
        <mat-label>Motivo</mat-label>
        <textarea matInput rows="2" maxlength="300" [(ngModel)]="motivo"></textarea>
        <mat-hint>Opcional. Os professores não veem o motivo.</mat-hint>
      </mat-form-field>
      <p class="nota">A falta justificada continua contando na frequência.</p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button *ngIf="data.falta.justificada" (click)="salvar(false)" [disabled]="salvando">Tirar justificativa</button>
      <button mat-button mat-dialog-close>Cancelar</button>
      <button mat-flat-button (click)="salvar(true)" [disabled]="salvando">{{ data.falta.justificada ? 'Salvar' : 'Justificar' }}</button>
    </mat-dialog-actions>
  `,
  styles: ['mat-form-field { width: 100%; } .nota { margin: 12px 0 0; font-size: 12px; color: var(--c-text-2); }'],
})
export class JustificarFaltaDialogComponent {
  motivo: string;
  salvando = false;
  readonly dia: string;

  constructor(
    private frequenciaService: FrequenciaService,
    private snack: MatSnackBar,
    private ref: MatDialogRef<JustificarFaltaDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: JustificarFaltaData,
  ) {
    this.motivo = data.falta.motivo ?? '';
    this.dia = formatarDataBr(data.falta.data);
  }

  salvar(justificada: boolean): void {
    this.salvando = true;
    this.frequenciaService.justificar(this.data.idAluno, this.data.falta.id, justificada,
      justificada ? this.motivo.trim() || undefined : undefined).subscribe({
      next: () => {
        this.snack.open(justificada ? 'Falta justificada.' : 'Justificativa retirada.', '', { duration: 3000 });
        this.ref.close(true);
      },
      error: () => {
        this.salvando = false;
        this.snack.open('Erro ao salvar a justificativa.', 'Fechar', { duration: 4000 });
      },
    });
  }
}
