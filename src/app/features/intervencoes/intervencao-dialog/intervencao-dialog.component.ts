import { formatarDataBr, hojeIso } from '../../../shared/utils/datas';
import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { IntervencaoService } from '../../../core/services/intervencao.service';
import { ObservacaoService } from '../../../core/services/observacao.service';
import { ObservacaoResponse } from '../../../core/models/observacao.model';

@Component({
  selector: 'app-intervencao-dialog',
  standalone: false,
  templateUrl: './intervencao-dialog.component.html',
})
export class IntervencaoDialogComponent implements OnInit {
  form: FormGroup;
  salvando = false;
  observacoes: ObservacaoResponse[] = [];

  tipos = [
    { valor: 'IMEDIATA', label: 'Imediata (concluída no ato)' },
    { valor: 'PLANEJADA', label: 'Planejada (acompanhamento)' },
  ];

  constructor(
    private fb: FormBuilder,
    private intervencaoService: IntervencaoService,
    private obsService: ObservacaoService,
    private snack: MatSnackBar,
    private dialogRef: MatDialogRef<IntervencaoDialogComponent>,
    @Inject(MAT_DIALOG_DATA) private data: { idInstituicao: number; idUsuario: number; idObservacao?: number }
  ) {
    this.form = this.fb.group({
      idObservacao: [data.idObservacao ?? null, Validators.required],
      descricao: ['', [Validators.required, Validators.minLength(10)]],
      tipo: ['PLANEJADA', Validators.required],
      dataIntervencao: [hojeIso(), Validators.required],
    });
  }

  ngOnInit(): void {
    this.obsService.listar(this.data.idInstituicao).subscribe({
      next: data => { this.observacoes = data; },
      error: () => {}
    });
  }

  resumoObservacao(obs: ObservacaoResponse): string {
    const data = formatarDataBr(obs.dataObservacao);
    return `${data} — ${obs.descricao.substring(0, 60)}${obs.descricao.length > 60 ? '…' : ''}`;
  }

  salvar(): void {
    if (this.form.invalid) return;
    this.salvando = true;
    const v = this.form.value;
    this.intervencaoService.criar({
      idInstituicao: this.data.idInstituicao,
      idObservacao: v.idObservacao,
      idUsuario: this.data.idUsuario,
      descricao: v.descricao,
      tipo: v.tipo,
      dataIntervencao: v.dataIntervencao,
    }).subscribe({
      next: () => {
        this.snack.open('Intervenção registrada!', '', { duration: 3000 });
        this.dialogRef.close(true);
      },
      error: () => {
        this.snack.open('Erro ao salvar intervenção.', 'Fechar', { duration: 4000 });
        this.salvando = false;
      }
    });
  }
}
