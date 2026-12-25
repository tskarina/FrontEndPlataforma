import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { DisciplinaAcompanhada } from '../../../core/models/aluno.model';

interface Ponto { x: number; y: number; bimestre: number; texto: string; }
interface Grafico { nome: string; pontos: Ponto[]; linhas: string[]; descricao: string; }

const ESQUERDA = 20;
const PASSO = 60;
const TOPO = 18;
const ALTURA = 70;

const y = (valor: number) => TOPO + ALTURA * (1 - valor / 10);
const formatar = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 1 });

/**
 * Nota de cada bimestre, um gráfico pequeno por disciplina e todos na mesma escala (0 a 10).
 * Uma linha por gráfico: juntas, as disciplinas virariam um emaranhado.
 */
@Component({
  selector: 'app-evolucao-notas',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="grade">
      <figure *ngFor="let g of graficos">
        <figcaption>{{ g.nome }}</figcaption>
        <svg viewBox="0 0 220 108" role="img" [attr.aria-label]="g.descricao">
          <line class="base" x1="8" x2="212" [attr.y1]="BASE" [attr.y2]="BASE" />
          <line class="media" x1="8" x2="212" [attr.y1]="MEDIA" [attr.y2]="MEDIA" />
          <polyline *ngFor="let l of g.linhas" [attr.points]="l" />
          <ng-container *ngFor="let p of g.pontos">
            <circle [attr.cx]="p.x" [attr.cy]="p.y" r="4" />
            <text class="valor" [attr.x]="p.x" [attr.y]="p.y - 8">{{ p.texto }}</text>
          </ng-container>
          <text class="eixo" *ngFor="let b of BIMESTRES" [attr.x]="X(b)" y="103">{{ b }}º</text>
        </svg>
      </figure>
    </div>
    <p class="legenda">Bimestres do ano letivo. A linha tracejada marca a média 7.</p>
  `,
  styles: [`
    :host { display: block; }
    .grade { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 16px 20px; }
    figure { margin: 0; min-width: 0; max-width: 280px; }
    figcaption { font-size: 13px; font-weight: 600; color: var(--c-text); }
    svg { display: block; width: 100%; height: auto; }
    line { stroke-width: 1; }
    .base { stroke: var(--c-border); }
    .media { stroke: var(--c-text-2); stroke-dasharray: 4 4; opacity: .6; }
    polyline { fill: none; stroke: var(--c-primary); stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; }
    circle { fill: var(--c-primary); stroke: var(--c-surface); stroke-width: 2; }
    text { text-anchor: middle; font-size: 11px; }
    .valor { fill: var(--c-text); font-weight: 600; paint-order: stroke; stroke: var(--c-surface); stroke-width: 3px; }
    .eixo { fill: var(--c-text-2); }
    .legenda { margin: 12px 0 0; font-size: 12px; color: var(--c-text-2); }
  `],
})
export class EvolucaoNotasComponent {
  readonly BIMESTRES = [1, 2, 3, 4];
  readonly BASE = y(0);
  readonly MEDIA = y(7);
  graficos: Grafico[] = [];

  @Input({ required: true }) set disciplinas(lista: DisciplinaAcompanhada[]) {
    this.graficos = lista.filter(d => d.notas.length).map(d => this.montar(d));
  }

  X(bimestre: number): number {
    return ESQUERDA + PASSO * (bimestre - 1);
  }

  private montar(d: DisciplinaAcompanhada): Grafico {
    const pontos = d.notas.map(n => ({
      x: this.X(n.bimestre), y: y(n.valor), bimestre: n.bimestre, texto: formatar(n.valor),
    }));
    // bimestre sem nota interrompe a linha, para não sugerir um valor que não existe
    const linhas = pontos.slice(1)
      .map((p, i) => ({ de: pontos[i], ate: p }))
      .filter(({ de, ate }) => ate.bimestre === de.bimestre + 1)
      .map(({ de, ate }) => `${de.x},${de.y} ${ate.x},${ate.y}`);
    return {
      nome: d.nome, pontos, linhas,
      descricao: `${d.nome}: ` + pontos.map(p => `${p.bimestre}º bimestre ${p.texto}`).join(', '),
    };
  }
}
