import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AlunoService } from '../../../core/services/aluno.service';
import { ObservacaoService } from '../../../core/services/observacao.service';
import { IntervencaoService } from '../../../core/services/intervencao.service';
import { AlunoResponse } from '../../../core/models/aluno.model';
import { TurmaResponse } from '../../../core/models/turma.model';

export interface TurmaAlunosData {
  turma: TurmaResponse;
  isProfessor?: boolean;
  isCoordenador?: boolean;
  idInstituicao?: number;
  idUsuario?: number;
}

@Component({
  selector: 'app-turma-alunos-dialog',
  standalone: false,
  templateUrl: './turma-alunos-dialog.component.html',
  styleUrl: './turma-alunos-dialog.component.scss',
})
export class TurmaAlunosDialogComponent implements OnInit {
  turma: TurmaResponse;
  alunos: AlunoResponse[] = [];
  carregando = true;
  busca = '';
  isProfessor: boolean;
  isCoordenador: boolean;
  obsCountMap: Record<number, number> = {};
  intervCountMap: Record<number, number> = {};

  constructor(
    @Inject(MAT_DIALOG_DATA) private data: TurmaAlunosData,
    private dialogRef: MatDialogRef<TurmaAlunosDialogComponent>,
    private alunoService: AlunoService,
    private obsService: ObservacaoService,
    private intervencaoService: IntervencaoService,
    private router: Router,
  ) {
    this.turma = data.turma;
    this.isProfessor = data.isProfessor ?? false;
    this.isCoordenador = data.isCoordenador ?? false;
  }

  ngOnInit(): void {
    if (this.isProfessor && this.data.idInstituicao) {
      forkJoin({
        alunos: this.alunoService.listarPorTurma(this.turma.id),
        obs: this.obsService.listar(this.data.idInstituicao),
      }).subscribe({
        next: ({ alunos, obs }) => {
          this.alunos = alunos;
          this.obsCountMap = {};
          obs.forEach(o => o.sujeitos.forEach(s => {
            this.obsCountMap[s.idAluno] = (this.obsCountMap[s.idAluno] ?? 0) + 1;
          }));
          this.carregando = false;
        },
        error: () => { this.carregando = false; }
      });
    } else if (this.isCoordenador && this.data.idInstituicao) {
      forkJoin({
        alunos: this.alunoService.listarPorTurma(this.turma.id),
        obs:    this.obsService.listar(this.data.idInstituicao),
        int:    this.intervencaoService.listar(this.data.idInstituicao),
      }).subscribe({
        next: ({ alunos, obs, int }) => {
          const obsNaTurma = obs.filter(o => o.idTurma === this.turma.id);
          const obsById = new Map(obsNaTurma.map(o => [o.id, o]));
          const obsIds = new Set(obsNaTurma.map(o => o.id));

          this.obsCountMap = {};
          obsNaTurma.forEach(o => o.sujeitos.forEach(s => {
            this.obsCountMap[s.idAluno] = (this.obsCountMap[s.idAluno] ?? 0) + 1;
          }));

          this.intervCountMap = {};
          int.filter(i => i.status !== 'CONCLUIDA' && obsIds.has(i.idObservacao)).forEach(i => {
            const o = obsById.get(i.idObservacao);
            if (!o) return;
            const sujeito = o.sujeitos.find(s => s.papel === 'PROTAGONISTA') ?? o.sujeitos[0];
            if (sujeito) {
              this.intervCountMap[sujeito.idAluno] = (this.intervCountMap[sujeito.idAluno] ?? 0) + 1;
            }
          });

          this.alunos = alunos.sort((a, b) => {
            const sa = (this.intervCountMap[a.id] ?? 0) * 3 + (this.obsCountMap[a.id] ?? 0);
            const sb = (this.intervCountMap[b.id] ?? 0) * 3 + (this.obsCountMap[b.id] ?? 0);
            return sb - sa;
          });
          this.carregando = false;
        },
        error: () => { this.carregando = false; }
      });
    } else {
      this.alunoService.listarPorTurma(this.turma.id).subscribe({
        next: alunos => { this.alunos = alunos; this.carregando = false; },
        error: () => { this.carregando = false; }
      });
    }
  }

  get filtrados(): AlunoResponse[] {
    if (!this.busca.trim()) return this.alunos;
    const t = this.busca.toLowerCase();
    return this.alunos.filter(a =>
      a.nomeAluno.toLowerCase().includes(t) || a.matriculaAluno.toLowerCase().includes(t)
    );
  }

  statusLabel(s: string): string {
    if (s === 'ATIVO') return 'Ativo';
    if (s === 'TRANSFERIDO') return 'Transferido';
    return 'Inativo';
  }

  calcularIdade(data?: string): string {
    if (!data) return '';
    const anos = Math.floor((Date.now() - new Date(data).getTime()) / (365.25 * 24 * 60 * 60 * 1000));
    return `${anos} anos`;
  }

  novaObservacaoAluno(aluno: AlunoResponse): void {
    this.dialogRef.close();
    this.router.navigate(['/observacoes'], {
      queryParams: { novaObservacao: 'true', idAluno: aluno.id }
    });
  }

  verObservacoesAluno(aluno: AlunoResponse): void {
    this.dialogRef.close();
    this.router.navigate(['/observacoes'], {
      queryParams: { filtroAluno: aluno.id, nomeAluno: aluno.nomeAluno }
    });
  }

  observacaoDaTurma(): void {
    this.dialogRef.close();
    this.router.navigate(['/observacoes'], {
      queryParams: { novaObservacao: 'true', idTurma: this.turma.id, escopo: 'TURMA' }
    });
  }

  obsCountLabel(idAluno: number): string | null {
    const n = this.obsCountMap[idAluno];
    return n ? `${n}` : null;
  }
}
