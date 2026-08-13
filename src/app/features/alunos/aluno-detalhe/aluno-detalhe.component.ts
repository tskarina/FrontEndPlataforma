import { Component, Inject, OnInit } from '@angular/core';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AlunoService } from '../../../core/services/aluno.service';
import { AlunoResponse, HistoricoAluno } from '../../../core/models/aluno.model';
import { TurmaResponse } from '../../../core/models/turma.model';
import { AlunoTrocarTurmaDialogComponent } from '../aluno-trocar-turma-dialog/aluno-trocar-turma-dialog.component';

export interface AlunoDetalheData {
  aluno: AlunoResponse;
  turmas: TurmaResponse[];
  isSecretaria: boolean;
  idInstituicao: number;
}

@Component({
  selector: 'app-aluno-detalhe',
  standalone: false,
  templateUrl: './aluno-detalhe.component.html',
  styleUrl: './aluno-detalhe.component.scss',
})
export class AlunoDetalheComponent implements OnInit {

  aluno: AlunoResponse;
  turmas: TurmaResponse[];
  isSecretaria: boolean;
  idInstituicao: number;
  atualizando = false;
  historico: HistoricoAluno | null = null;

  constructor(
    @Inject(MAT_BOTTOM_SHEET_DATA) data: AlunoDetalheData,
    private sheetRef: MatBottomSheetRef<AlunoDetalheComponent>,
    private alunoService: AlunoService,
    private dialog: MatDialog,
    private snack: MatSnackBar,
  ) {
    this.aluno = data.aluno;
    this.turmas = data.turmas;
    this.isSecretaria = data.isSecretaria;
    this.idInstituicao = data.idInstituicao;
  }

  ngOnInit(): void {
    this.alunoService.historico(this.aluno.id).subscribe({
      next: h => { this.historico = h; },
    });
  }

  get nomeTurmaAtual(): string {
    if (!this.aluno.idTurma) return '—';
    return this.turmas.find(t => t.id === this.aluno.idTurma)?.nomeTurma ?? '—';
  }

  calcularIdade(dataNascimento?: string): string {
    if (!dataNascimento) return '—';
    const anos = Math.floor(
      (Date.now() - new Date(dataNascimento).getTime()) / (365.25 * 24 * 60 * 60 * 1000)
    );
    return `${anos} anos`;
  }

  formatarData(dataIso: string): string {
    return new Date(dataIso).toLocaleDateString('pt-BR');
  }

  transferir(): void {
    if (!confirm(`Marcar "${this.aluno.nomeAluno}" como transferido?`)) return;
    this.atualizando = true;
    this.alunoService.transferir(this.aluno.id).subscribe({
      next: (atualizado) => {
        this.aluno = atualizado;
        this.snack.open('Aluno transferido.', '', { duration: 3000 });
        this.atualizando = false;
        this.sheetRef.dismiss({ atualizado: true });
      },
      error: () => {
        this.snack.open('Erro ao transferir.', 'Fechar', { duration: 4000 });
        this.atualizando = false;
      }
    });
  }

  desativar(): void {
    if (!confirm(`Desativar "${this.aluno.nomeAluno}"?`)) return;
    this.atualizando = true;
    this.alunoService.desativar(this.aluno.id).subscribe({
      next: (atualizado) => {
        this.aluno = atualizado;
        this.snack.open('Aluno desativado.', '', { duration: 3000 });
        this.atualizando = false;
        this.sheetRef.dismiss({ atualizado: true });
      },
      error: () => {
        this.snack.open('Erro ao desativar.', 'Fechar', { duration: 4000 });
        this.atualizando = false;
      }
    });
  }

  trocarTurma(): void {
    const ref = this.dialog.open(AlunoTrocarTurmaDialogComponent, {
      width: '380px',
      data: { aluno: this.aluno, turmas: this.turmas, idInstituicao: this.idInstituicao }
    });
    ref.afterClosed().subscribe(trocou => {
      if (trocou) this.sheetRef.dismiss({ atualizado: true });
    });
  }

  fechar(): void {
    this.sheetRef.dismiss();
  }
}
