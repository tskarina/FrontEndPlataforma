import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { from, of } from 'rxjs';
import { catchError, mergeMap, toArray } from 'rxjs/operators';
import { AlunoService } from '../../../core/services/aluno.service';
import { TurmaResponse } from '../../../core/models/turma.model';

export interface LinhaImportacao {
  nomeAluno: string;
  matriculaAluno: string;
  dataNascimentoAluno?: string;
  idTurma: number | null;
  erro?: string;
}

@Component({
  selector: 'app-aluno-importar-dialog',
  standalone: false,
  templateUrl: './aluno-importar-dialog.component.html',
  styleUrl: './aluno-importar-dialog.component.scss',
})
export class AlunoImportarDialogComponent {
  linhas: LinhaImportacao[] = [];
  importando = false;
  progresso = 0;

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: { idInstituicao: number; turmas: TurmaResponse[] },
    private dialogRef: MatDialogRef<AlunoImportarDialogComponent>,
    private alunoService: AlunoService,
    private snack: MatSnackBar,
  ) {}

  get linhasValidas(): LinhaImportacao[] {
    return this.linhas.filter(l => !l.erro);
  }

  onArquivo(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const texto = (e.target?.result as string) ?? '';
      this.parseCSV(texto);
    };
    reader.readAsText(file, 'utf-8');
  }

  private parseCSV(texto: string): void {
    const linhas = texto.replace(/\r/g, '').split('\n').filter(l => l.trim());
    if (linhas.length < 2) { this.linhas = []; return; }

    this.linhas = linhas.slice(1).map(linha => {
      const cols = linha.split(';').map(c => c.trim().replace(/^"|"$/g, ''));
      const [nome, matricula, dataNasc, nomeTurma] = cols;
      const turma = this.data.turmas.find(t =>
        t.nomeTurma.toLowerCase() === (nomeTurma ?? '').toLowerCase()
      );
      const row: LinhaImportacao = {
        nomeAluno:          nome,
        matriculaAluno:     matricula,
        dataNascimentoAluno: dataNasc || undefined,
        idTurma:            turma?.id ?? null,
      };
      if (!nome || nome.length < 3) row.erro = 'Nome inválido';
      else if (!matricula)          row.erro = 'Matrícula ausente';
      else if (!turma)              row.erro = `Turma "${nomeTurma}" não encontrada`;
      return row;
    }).filter(l => l.nomeAluno);
  }

  importar(): void {
    const validas = this.linhasValidas;
    if (!validas.length) return;
    this.importando = true;
    this.progresso = 0;

    from(validas).pipe(
      mergeMap(l => this.alunoService.criar({
        idInstituicao:       this.data.idInstituicao,
        nomeAluno:           l.nomeAluno,
        matriculaAluno:      l.matriculaAluno,
        idTurma:             l.idTurma!,
        dataNascimentoAluno: l.dataNascimentoAluno,
      }).pipe(
        mergeMap(res => { this.progresso++; return of({ ok: true as const, res }); }),
        catchError(err => {
          this.progresso++;
          const msg = err?.error?.mensagem ?? 'Erro desconhecido';
          return of({ ok: false as const, matricula: l.matriculaAluno, msg });
        }),
      ), 3),
      toArray(),
    ).subscribe({
      next: (resultados) => {
        const sucessos = resultados.filter(r => r.ok).length;
        const falhas   = resultados.filter(r => !r.ok);
        if (falhas.length === 0) {
          this.snack.open(`${sucessos} aluno(s) importado(s) com sucesso!`, '', { duration: 4000 });
        } else {
          const msgs = falhas.map(f => !f.ok ? `${f.matricula}: ${f.msg}` : '').join('\n');
          this.snack.open(
            `${sucessos} importado(s), ${falhas.length} com erro:\n${msgs}`,
            'Fechar', { duration: 8000 }
          );
        }
        this.importando = false;
        if (sucessos > 0) this.dialogRef.close(true);
      },
      error: () => {
        this.snack.open('Erro inesperado durante a importação.', 'Fechar', { duration: 4000 });
        this.importando = false;
      }
    });
  }

  nomeTurma(idTurma: number | null): string {
    if (idTurma == null) return '—';
    return this.data.turmas.find(t => t.id === idTurma)?.nomeTurma ?? '—';
  }

  cancelar(): void {
    this.dialogRef.close();
  }

  baixarModelo(): void {
    const csv = 'Nome;Matrícula;DataNascimento;Turma\r\nJoão Silva;2026001;2015-03-14;Turma A\r\nMaria Souza;2026002;;Turma B\r\n';
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'modelo_importacao_alunos.csv'; a.click();
    URL.revokeObjectURL(url);
  }
}
