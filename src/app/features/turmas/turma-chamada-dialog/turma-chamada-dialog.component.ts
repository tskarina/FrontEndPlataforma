import { Component, Inject, OnDestroy, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subscription } from 'rxjs';
import { Chamada, FrequenciaService, LinhaChamada } from '../../../core/services/frequencia.service';
import {
  JustificarFaltaData, JustificarFaltaDialogComponent,
} from '../../../shared/components/justificar-falta-dialog/justificar-falta-dialog.component';
import { formatarDataBr, hojeIso } from '../../../shared/utils/datas';

export interface TurmaChamadaDialogData {
  idTurma: number;
  nomeTurma: string;
  /** Gestão e secretaria; o professor faz a chamada. */
  podeJustificar: boolean;
}

@Component({
  selector: 'app-turma-chamada-dialog',
  standalone: false,
  templateUrl: './turma-chamada-dialog.component.html',
  styleUrls: ['./turma-chamada-dialog.component.scss'],
})
export class TurmaChamadaDialogComponent implements OnInit, OnDestroy {
  readonly hoje = hojeIso();
  data = this.hoje;
  chamada: Chamada | null = null;
  carregando = true;
  salvando = false;
  private busca?: Subscription;

  constructor(
    private frequenciaService: FrequenciaService,
    private snack: MatSnackBar,
    private dialog: MatDialog,
    private dialogRef: MatDialogRef<TurmaChamadaDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public info: TurmaChamadaDialogData,
  ) {}

  ngOnInit(): void {
    this.carregar();
  }

  ngOnDestroy(): void {
    this.busca?.unsubscribe();
  }

  get faltas(): LinhaChamada[] {
    return this.chamada?.alunos.filter(a => !a.presente) ?? [];
  }

  get resumo(): string {
    const n = this.faltas.length;
    return n === 0 ? 'Ninguém faltou' : `${n} ${n === 1 ? 'falta' : 'faltas'} de ${this.chamada!.alunos.length} alunos`;
  }

  /** Trocar de dia descarta a busca anterior, para uma resposta atrasada não aparecer no dia errado. */
  carregar(): void {
    this.busca?.unsubscribe();
    this.chamada = null;
    if (!this.data || this.data > this.hoje) {
      this.carregando = false;
      return;
    }
    this.carregando = true;
    this.busca = this.frequenciaService.chamada(this.info.idTurma, this.data).subscribe({
      next: c => { this.chamada = c; this.carregando = false; },
      error: () => this.falhar('Erro ao carregar a chamada.'),
    });
  }

  salvar(): void {
    this.salvando = true;
    this.frequenciaService.lancar(this.info.idTurma, this.chamada!.data, this.faltas.map(a => a.idAluno)).subscribe({
      next: () => {
        this.snack.open('Chamada salva!', '', { duration: 3000 });
        this.dialogRef.close(true);
      },
      error: () => this.falhar('Erro ao salvar a chamada.'),
    });
  }

  apagar(): void {
    if (!confirm(`Apagar a chamada de ${formatarDataBr(this.chamada!.data)}, com as justificativas do dia? Não dá para desfazer.`)) return;
    this.salvando = true;
    this.frequenciaService.apagar(this.info.idTurma, this.chamada!.data).subscribe({
      next: () => {
        this.salvando = false;
        this.snack.open('Chamada apagada.', '', { duration: 3000 });
        this.carregar();
      },
      error: () => this.falhar('Erro ao apagar a chamada.'),
    });
  }

  justificar(a: LinhaChamada): void {
    this.dialog.open<JustificarFaltaDialogComponent, JustificarFaltaData, boolean>(JustificarFaltaDialogComponent, {
      width: '400px',
      data: {
        idAluno: a.idAluno,
        nomeAluno: a.nomeAluno,
        falta: { id: a.id!, data: this.chamada!.data, justificada: a.justificada, motivo: a.motivo },
      },
    }).afterClosed().subscribe(mudou => { if (mudou) this.carregar(); });
  }

  private falhar(mensagem: string): void {
    this.carregando = false;
    this.salvando = false;
    this.snack.open(mensagem, 'Fechar', { duration: 4000 });
  }
}
