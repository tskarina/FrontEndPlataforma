import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { AcompanhamentoComportamento, Situacao } from '../../../core/models/aluno.model';

/** Cor sempre acompanhada de ícone e texto, para quem não distingue cores. */
const APARENCIA: Record<Situacao, { rotulo: string; icone: string }> = {
  SEM_DADOS: { rotulo: 'Sem dados', icone: 'remove' },
  VERDE: { rotulo: 'Em dia', icone: 'check' },
  AMARELO: { rotulo: 'Acompanhar', icone: 'visibility' },
  LARANJA: { rotulo: 'Atenção', icone: 'warning' },
  VERMELHO: { rotulo: 'Prioridade', icone: 'priority_high' },
};

@Component({
  selector: 'app-anel-acompanhamento',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <div class="anel" [ngClass]="'nivel-' + dados.situacao.toLowerCase()">
      <div class="circulo" role="img" [attr.aria-label]="'Comportamento: ' + aparencia.rotulo">
        <svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="27" /></svg>
        <mat-icon>{{ aparencia.icone }}</mat-icon>
      </div>
      <div class="texto">
        <span class="titulo">Comportamento · últimos {{ dados.dias }} dias</span>
        <strong>{{ aparencia.rotulo }}</strong>
        <span class="motivo">{{ motivo }}</span>
        <span class="selo" *ngIf="dados.emAcompanhamento"><mat-icon>handshake</mat-icon> Em acompanhamento</span>
      </div>
    </div>
  `,
  styles: [`
    .anel { display: flex; gap: 16px; align-items: center; --cor: var(--c-nivel-sem-dados); }
    .nivel-verde { --cor: var(--c-nivel-verde); }
    .nivel-amarelo { --cor: var(--c-nivel-amarelo); }
    .nivel-laranja { --cor: var(--c-nivel-laranja); }
    .nivel-vermelho { --cor: var(--c-nivel-vermelho); }
    .circulo { position: relative; width: 64px; height: 64px; flex: none; }
    svg { width: 100%; height: 100%; }
    circle { fill: none; stroke: var(--cor); stroke-width: 8; }
    .circulo mat-icon { position: absolute; inset: 0; margin: auto; color: var(--cor); }
    .texto { display: flex; flex-direction: column; gap: 2px; }
    .titulo, .motivo { font-size: 12px; color: var(--c-text-2); }
    .selo { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; color: var(--c-primary); }
    .selo mat-icon { font-size: 14px; width: 14px; height: 14px; }
  `],
})
export class AnelAcompanhamentoComponent {
  @Input({ required: true }) dados!: AcompanhamentoComportamento;

  get aparencia() {
    return APARENCIA[this.dados.situacao];
  }

  get motivo(): string {
    const d = this.dados;
    const partes = [
      this.contar(d.urgentes, 'urgente', 'urgentes'),
      this.contar(d.preocupantes, 'preocupante', 'preocupantes'),
      this.contar(d.atencao, 'de atenção', 'de atenção'),
      this.contar(d.positivas, 'positivo', 'positivos'),
      this.contar(d.semClassificacao, 'sem classificação', 'sem classificação'),
    ].filter(Boolean);
    return partes.length ? `Registros: ${partes.join(', ')}` : 'Nenhum registro de comportamento no período';
  }

  private contar(n: number, um: string, varios: string): string {
    return n ? `${n} ${n === 1 ? um : varios}` : '';
  }
}
