import { Component, Inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AlunoResponse, IntervencaoHistorico } from '../../../core/models/aluno.model';
import { ContatoFamilia, MEIOS, MeioContato } from '../../../core/models/contato.model';
import { ContatoService } from '../../../core/services/contato.service';
import { formatarDataBr, hojeIso } from '../../../shared/utils/datas';

export interface ContatoDialogData {
  aluno: AlunoResponse;
  intervencoes: IntervencaoHistorico[];
  /** Conversa anterior, quando esta é o retorno combinado nela. */
  retornoDe?: ContatoFamilia;
}

@Component({
  selector: 'app-contato-dialog',
  standalone: false,
  templateUrl: './contato-dialog.component.html',
  styles: ['mat-form-field { width: 100%; } .dupla { display: flex; gap: 12px; } .anterior { margin: 0 0 16px; }'],
})
export class ContatoDialogComponent {
  readonly hoje = hojeIso();
  readonly meios = Object.entries(MEIOS) as [MeioContato, string][];
  readonly form: FormGroup;
  salvando = false;

  constructor(
    fb: FormBuilder,
    private contatoService: ContatoService,
    private snack: MatSnackBar,
    private dialogRef: MatDialogRef<ContatoDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: ContatoDialogData,
  ) {
    const anterior = data.retornoDe;
    // só oferece a intervenção anterior se ela ainda está entre as que a pessoa vê
    const intervencao = data.intervencoes.find(i => i.id === anterior?.idIntervencao)?.id ?? null;
    this.form = fb.group({
      data: [this.hoje, Validators.required],
      meio: [anterior?.meio ?? 'TELEFONE', Validators.required],
      comQuem: [anterior?.comQuem ?? data.aluno.nomeResponsavel ?? '', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(120)]],
      combinado: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(1000)]],
      dataRetorno: [''],
      idIntervencao: [intervencao],
    });
  }

  get dataNoFuturo(): boolean {
    return this.form.value.data > this.hoje;
  }

  get retornoInvalido(): boolean {
    const { data, dataRetorno } = this.form.value;
    return !!dataRetorno && dataRetorno <= data;
  }

  get invalido(): boolean {
    return this.form.invalid || this.dataNoFuturo || this.retornoInvalido;
  }

  rotulo(i: IntervencaoHistorico): string {
    return `${formatarDataBr(i.dataIntervencao)} · ${i.descricao}`;
  }

  formatarData(iso: string): string {
    return formatarDataBr(iso);
  }

  salvar(): void {
    if (this.invalido || this.salvando) return;
    this.salvando = true;
    const v = this.form.value;
    this.contatoService.registrar(this.data.aluno.id, {
      data: v.data,
      meio: v.meio,
      comQuem: v.comQuem.trim(),
      combinado: v.combinado.trim(),
      dataRetorno: v.dataRetorno || undefined,
      idIntervencao: v.idIntervencao ?? undefined,
      idRetornoDe: this.data.retornoDe?.id,
    }).subscribe({
      next: () => {
        this.snack.open('Contato registrado!', '', { duration: 3000 });
        this.dialogRef.close(true);
      },
      error: () => {
        this.snack.open('Erro ao registrar o contato.', 'Fechar', { duration: 4000 });
        this.salvando = false;
      }
    });
  }
}
