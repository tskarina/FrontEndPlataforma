import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

export interface ConfirmDialogData {
  titulo: string;
  mensagem: string;
  labelConfirmar?: string;
}

@Component({
  selector: 'app-confirm-dialog',
  standalone: false,
  template: `
    <div class="confirm-wrap">
      <h2 class="confirm-title">{{ data.titulo }}</h2>
      <p class="confirm-msg">{{ data.mensagem }}</p>
      <div class="confirm-actions">
        <button mat-button (click)="cancelar()">Cancelar</button>
        <button mat-flat-button color="warn" (click)="confirmar()">
          {{ data.labelConfirmar ?? 'Excluir' }}
        </button>
      </div>
    </div>
  `,
  styles: [`
    .confirm-wrap { padding: 24px; }
    .confirm-title { margin: 0 0 12px; font-size: 18px; font-weight: 700; }
    .confirm-msg { margin: 0 0 24px; color: #666; font-size: 14px; line-height: 1.5; }
    .confirm-actions { display: flex; justify-content: flex-end; gap: 8px; }
  `]
})
export class ConfirmDialogComponent {
  constructor(
    @Inject(MAT_DIALOG_DATA) public data: ConfirmDialogData,
    private dialogRef: MatDialogRef<ConfirmDialogComponent>
  ) {}

  confirmar(): void { this.dialogRef.close(true); }
  cancelar(): void { this.dialogRef.close(false); }
}
