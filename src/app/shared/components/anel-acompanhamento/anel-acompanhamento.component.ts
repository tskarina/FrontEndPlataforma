import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { AcompanhamentoAprendizagem, AcompanhamentoComportamento, DisciplinaAcompanhada, Situacao } from '../../../core/models/aluno.model';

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
    <div class="anel" [class.compacto]="compacto">
      <div class="circulo" role="img" [attr.aria-label]="descricao">
        <svg viewBox="0 0 88 88">
          <!-- anel de fora: aprendizagem, uma fatia por disciplina -->
          <circle *ngFor="let f of fatias" cx="44" cy="44" r="40" [ngClass]="classe(f.situacao)"
            [attr.stroke-dasharray]="f.traco" [attr.stroke-dashoffset]="f.inicio" transform="rotate(-90 44 44)" />
          <!-- anel de dentro: comportamento -->
          <circle cx="44" cy="44" r="29" [ngClass]="classe(dados.situacao)" />
        </svg>
        <mat-icon [ngClass]="classe(dados.situacao)">{{ aparencia.icone }}</mat-icon>
      </div>
      <div class="texto" *ngIf="!compacto">
        <span class="titulo">Comportamento (anel de dentro) · últimos {{ dados.dias }} dias</span>
        <strong>{{ aparencia.rotulo }}</strong>
        <span class="motivo">{{ motivo }}</span>
        <span class="selo" *ngIf="dados.emAcompanhamento"><mat-icon>handshake</mat-icon> Em acompanhamento</span>
      </div>
    </div>

    <div class="disciplinas" *ngIf="!compacto && aprendizagem?.seAplica && aprendizagem!.disciplinas.length">
      <span class="titulo">Aprendizagem (anel de fora)</span>
      <div class="disciplina" *ngFor="let d of aprendizagem!.disciplinas">
        <mat-icon [ngClass]="classe(d.situacao)">{{ APARENCIA[d.situacao].icone }}</mat-icon>
        <span class="nome">{{ d.nome }}<span class="motivo">{{ nota(d) }}</span></span>
        <strong>{{ APARENCIA[d.situacao].rotulo }}</strong>
      </div>
    </div>
  `,
  styles: [`
    .anel { display: flex; gap: 16px; align-items: center; }
    .compacto .circulo { width: 48px; height: 48px; }
    .compacto .circulo mat-icon { font-size: 18px; width: 18px; height: 18px; line-height: 18px; }
    .nivel-sem_dados { --cor: var(--c-nivel-sem-dados); }
    .nivel-verde { --cor: var(--c-nivel-verde); }
    .nivel-amarelo { --cor: var(--c-nivel-amarelo); }
    .nivel-laranja { --cor: var(--c-nivel-laranja); }
    .nivel-vermelho { --cor: var(--c-nivel-vermelho); }
    .circulo { position: relative; width: 88px; height: 88px; flex: none; }
    svg { width: 100%; height: 100%; }
    circle { fill: none; stroke: var(--cor); stroke-width: 7; }
    .circulo mat-icon { position: absolute; inset: 0; margin: auto; }
    mat-icon[class*='nivel-'] { color: var(--cor); }
    .disciplinas { display: flex; flex-direction: column; gap: 6px; margin-top: 12px; }
    .disciplina { display: flex; align-items: center; gap: 8px; font-size: 13px; }
    .disciplina mat-icon { font-size: 18px; width: 18px; height: 18px; line-height: 18px; flex: none; }
    .disciplina .nome { flex: 1; display: flex; flex-direction: column; }
    .texto { display: flex; flex-direction: column; gap: 2px; }
    .titulo, .motivo { font-size: 12px; color: var(--c-text-2); }
    .selo { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; color: var(--c-primary); }
    .selo mat-icon { font-size: 14px; width: 14px; height: 14px; }
  `],
})
export class AnelAcompanhamentoComponent {
  @Input({ required: true }) dados!: AcompanhamentoComportamento;

  @Input() aprendizagem?: AcompanhamentoAprendizagem;
  /** Só o desenho, para listas. */
  @Input() compacto = false;

  readonly APARENCIA = APARENCIA;

  /** Fatias iguais do anel de fora, com um respiro entre elas. */
  get fatias(): { situacao: Situacao; traco: string; inicio: number }[] {
    const lista = this.aprendizagem?.seAplica ? this.aprendizagem.disciplinas : [];
    const volta = 2 * Math.PI * 40;
    const parte = volta / (lista.length || 1);
    const respiro = lista.length > 1 ? 3 : 0;
    return lista.map((d, i) => ({
      situacao: d.situacao,
      traco: `${parte - respiro} ${volta - parte + respiro}`,
      inicio: -i * parte,
    }));
  }

  get descricao(): string {
    const notas = this.aprendizagem?.disciplinas.map(d => `${d.nome}: ${APARENCIA[d.situacao].rotulo}`) ?? [];
    return [`Comportamento: ${this.aparencia.rotulo}`, ...notas].join('. ');
  }

  classe(situacao: Situacao): string {
    return 'nivel-' + situacao.toLowerCase();
  }

  nota(d: DisciplinaAcompanhada): string {
    if (d.valor == null) return 'sem nota';
    const formatar = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 1 });
    const queda = d.emQueda && d.anterior != null ? ` ↓ era ${formatar(d.anterior)}` : '';
    return `${formatar(d.valor)} no ${d.bimestre}º bim.${queda}`;
  }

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
