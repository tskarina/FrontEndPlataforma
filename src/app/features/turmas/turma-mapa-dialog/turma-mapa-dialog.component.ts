import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { AlunoMapa } from '../../../core/models/aluno.model';
import { TurmaService } from '../../../core/services/turma.service';

export interface TurmaMapaDialogData {
  idTurma: number;
  nomeTurma: string;
}

const ROTULOS: Record<string, string> = {
  VERMELHO: 'Prioridade', LARANJA: 'Atenção', AMARELO: 'Acompanhar', VERDE: 'Em dia', SEM_DADOS: 'Sem dados',
};

@Component({
  selector: 'app-turma-mapa-dialog',
  standalone: false,
  template: `
    <h2 mat-dialog-title>Acompanhamento · {{ data.nomeTurma }}</h2>
    <mat-dialog-content>
      <p class="legenda">Quem mais precisa de ação vem primeiro. A cor é a do caso mais grave.</p>
      <mat-progress-bar mode="indeterminate" *ngIf="carregando"></mat-progress-bar>
      <p *ngIf="erro">Não foi possível carregar o acompanhamento.</p>
      <p *ngIf="!carregando && !erro && !alunos.length">Nenhum aluno ativo nesta turma.</p>
      <button type="button" class="linha" *ngFor="let a of alunos" (click)="abrir(a)">
        <app-anel-acompanhamento #anel [compacto]="true" [dados]="a.acompanhamento.comportamento"
          [aprendizagem]="a.acompanhamento.aprendizagem"></app-anel-acompanhamento>
        <span class="nome">{{ a.nomeAluno }}
          <small>{{ rotulo(a) }}<ng-container *ngIf="anel.motivos.length"> — {{ anel.motivos.join(' · ') }}</ng-container><ng-container *ngIf="a.acompanhamento.comportamento.emAcompanhamento"> · em acompanhamento</ng-container></small>
        </span>
      </button>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Fechar</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .legenda { font-size: 12px; color: var(--c-text-2); margin-top: 0; }
    .linha { display: flex; align-items: center; gap: 12px; width: 100%; padding: 8px 0; text-align: left;
      font: inherit; color: var(--c-text); background: none; border: 0; border-bottom: 1px solid var(--c-border); cursor: pointer; }
    .linha:hover { background: var(--c-primary-lt); }
    .nome { display: flex; flex-direction: column; }
    small { color: var(--c-text-2); }
  `],
})
export class TurmaMapaDialogComponent implements OnInit {
  alunos: AlunoMapa[] = [];
  carregando = true;
  erro = false;

  constructor(
    private turmaService: TurmaService,
    private router: Router,
    private dialogRef: MatDialogRef<TurmaMapaDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: TurmaMapaDialogData,
  ) {}

  ngOnInit(): void {
    this.turmaService.acompanhamento(this.data.idTurma).subscribe({
      next: lista => { this.alunos = lista; this.carregando = false; },
      error: () => { this.erro = true; this.carregando = false; },
    });
  }

  rotulo(a: AlunoMapa): string {
    return ROTULOS[a.situacao];
  }

  abrir(a: AlunoMapa): void {
    this.dialogRef.close();
    this.router.navigate(['/alunos'], { queryParams: { aluno: a.idAluno } });
  }
}
