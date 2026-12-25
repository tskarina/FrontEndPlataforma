import { daquiADias, formatarDataBr, hojeIso } from '../../../shared/utils/datas';
import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { IntervencaoService } from '../../../core/services/intervencao.service';
import { ObservacaoService } from '../../../core/services/observacao.service';
import { ObservacaoResponse } from '../../../core/models/observacao.model';

export interface IntervencaoDialogData {
  idInstituicao: number;
  idUsuario: number;
  idObservacao?: number;
  /** Vindo do card de um aluno: só as observações dele. */
  idAluno?: number;
  /** Vindo do card "Turma toda": só as observações da turma inteira. */
  idTurma?: number;
}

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
    @Inject(MAT_DIALOG_DATA) public data: IntervencaoDialogData
  ) {
    this.form = this.fb.group({
      idObservacao: [data.idObservacao ?? null, Validators.required],
      descricao: ['', [Validators.required, Validators.minLength(10)]],
      tipo: ['PLANEJADA', Validators.required],
      dataIntervencao: [hojeIso(), Validators.required],
      prazo: [daquiADias(30)],
    });
  }

  ngOnInit(): void {
    this.obsService.listar(this.data.idInstituicao).subscribe({
      next: data => {
        const { idAluno, idTurma } = this.data;
        this.observacoes = data
          .filter(o => idAluno === undefined || o.sujeitos.some(s => s.idAluno === idAluno))
          .filter(o => idTurma === undefined || (o.escopo === 'TURMA' && o.idTurma === idTurma))
          .sort((a, b) => b.dataObservacao.localeCompare(a.dataObservacao) || b.id - a.id);
        const filtrado = idAluno !== undefined || idTurma !== undefined;
        if (filtrado && !this.form.value.idObservacao && this.observacoes.length > 0) {
          this.form.get('idObservacao')?.setValue(this.observacoes[0].id);
        }
      },
      error: () => {}
    });
  }

  resumoObservacao(obs: ObservacaoResponse): string {
    const data = formatarDataBr(obs.dataObservacao);
    const texto = `${obs.descricao.substring(0, 60)}${obs.descricao.length > 60 ? '…' : ''}`;
    // Na lista geral, o nome do aluno ajuda a achar a observação certa.
    if (this.data.idAluno !== undefined) return `${data} — ${texto}`;
    const quem = obs.escopo === 'TURMA' ? 'Turma toda'
      : obs.sujeitos.map(s => s.nomeAluno).filter(n => !!n).join(', ');
    return `${quem} · ${data} — ${texto}`;
  }

  get planejada(): boolean {
    return this.form.value.tipo === 'PLANEJADA';
  }

  /** O prazo é opcional, mas não pode vir antes da intervenção. */
  get prazoAntesDaData(): boolean {
    const { prazo, dataIntervencao } = this.form.value;
    return this.planejada && !!prazo && !!dataIntervencao && prazo < dataIntervencao;
  }

  salvar(): void {
    if (this.form.invalid || this.prazoAntesDaData) return;
    this.salvando = true;
    const v = this.form.value;
    this.intervencaoService.criar({
      idInstituicao: this.data.idInstituicao,
      idObservacao: v.idObservacao,
      idUsuario: this.data.idUsuario,
      descricao: v.descricao,
      tipo: v.tipo,
      dataIntervencao: v.dataIntervencao,
      prazo: this.planejada && v.prazo ? v.prazo : undefined,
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
