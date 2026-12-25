import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { RESULTADOS, ResultadoIntervencao } from '../../../core/models/intervencao.model';
import { daquiADias, hojeIso } from '../../../shared/utils/datas';

export interface IntervencaoAcaoData {
  acao: 'concluir' | 'prazo';
  prazo?: string;
  dataIntervencao: string;
}

/** Pergunta o resultado (ao concluir) ou o novo prazo. Fecha com o valor escolhido. */
@Component({
  selector: 'app-intervencao-acao-dialog',
  standalone: false,
  template: `
    <h2 mat-dialog-title>{{ data.acao === 'concluir' ? 'Concluir intervenção' : 'Prazo da intervenção' }}</h2>
    <mat-dialog-content>
      <ng-container *ngIf="data.acao === 'concluir'; else novoPrazo">
        <p id="pergunta">Qual foi o resultado?</p>
        <mat-button-toggle-group vertical aria-labelledby="pergunta" (change)="valor = $event.value">
          <mat-button-toggle *ngFor="let r of resultados" [value]="r">{{ RESULTADOS[r] }}</mat-button-toggle>
        </mat-button-toggle-group>
      </ng-container>
      <ng-template #novoPrazo>
        <mat-form-field appearance="outline">
          <mat-label>Ver o resultado até</mat-label>
          <input matInput type="date" [min]="minimo" [value]="valor" (input)="valor = $any($event.target).value" />
        </mat-form-field>
      </ng-template>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancelar</button>
      <button mat-flat-button color="primary" [disabled]="!valido" (click)="ref.close(valor)">
        {{ data.acao === 'concluir' ? 'Concluir' : 'Salvar' }}
      </button>
    </mat-dialog-actions>
  `,
})
export class IntervencaoAcaoDialogComponent {
  readonly RESULTADOS = RESULTADOS;
  readonly resultados = Object.keys(RESULTADOS) as ResultadoIntervencao[];
  /** Um prazo novo é daqui para a frente. */
  readonly minimo: string;
  valor = '';

  constructor(
    public ref: MatDialogRef<IntervencaoAcaoDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: IntervencaoAcaoData,
  ) {
    this.minimo = data.dataIntervencao > hojeIso() ? data.dataIntervencao : hojeIso();
    if (data.acao === 'prazo') {
      this.valor = data.prazo && data.prazo >= this.minimo ? data.prazo : daquiADias(15);
    }
  }

  get valido(): boolean {
    return !!this.valor && (this.data.acao === 'concluir' || this.valor >= this.minimo);
  }
}
