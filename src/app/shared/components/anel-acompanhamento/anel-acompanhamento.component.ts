import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import {
  AcompanhamentoAprendizagem, AcompanhamentoComportamento, AcompanhamentoFrequencia, DisciplinaAcompanhada, RegistroAtitudinal, Situacao,
} from '../../../core/models/aluno.model';
import { formatarDataBr } from '../../utils/datas';

/** Cor sempre acompanhada de ícone e texto, para quem não distingue cores. */
export const APARENCIA: Record<Situacao, { rotulo: string; icone: string }> = {
  SEM_DADOS: { rotulo: 'Sem dados', icone: 'remove' },
  VERDE: { rotulo: 'Em dia', icone: 'check' },
  AMARELO: { rotulo: 'Acompanhar', icone: 'visibility' },
  LARANJA: { rotulo: 'Planejar ação', icone: 'warning' },
  VERMELHO: { rotulo: 'Agir agora', icone: 'priority_high' },
};

/** Da menos para a mais grave. */
export const ORDEM: Situacao[] = ['SEM_DADOS', 'VERDE', 'AMARELO', 'LARANJA', 'VERMELHO'];

/** Cada nível de observação usa a cor da situação a que leva. Os de antes da classificação não têm nível. */
const GRUPOS: { nivel: RegistroAtitudinal['nivel']; rotulo: string; cor: Situacao }[] = [
  { nivel: 'URGENTE', rotulo: 'Urgente', cor: 'VERMELHO' },
  { nivel: 'PREOCUPANTE', rotulo: 'Preocupante', cor: 'LARANJA' },
  { nivel: 'ATENCAO', rotulo: 'Atenção', cor: 'AMARELO' },
  { nivel: 'POSITIVA', rotulo: 'Positiva', cor: 'VERDE' },
  { nivel: undefined, rotulo: 'Sem nível', cor: 'SEM_DADOS' },
];
type Grupo = (typeof GRUPOS)[number] & { registros: RegistroAtitudinal[] };

type Formato = 'bolinhas' | 'numeros' | 'barras';
const FORMATOS: { id: Formato; rotulo: string; icone: string }[] = [
  { id: 'bolinhas', rotulo: 'Uma bolinha por observação', icone: 'more_horiz' },
  { id: 'numeros', rotulo: 'Bolinhas com número', icone: 'looks_3' },
  { id: 'barras', rotulo: 'Uma barra por nível', icone: 'align_horizontal_left' },
];
const CHAVE_FORMATO = 'atitudinal.exibicao';

const formatar = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 1 });

@Component({
  selector: 'app-anel-acompanhamento',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <!-- lista (mapa da turma): um círculo pequeno com o caso mais grave -->
    <div *ngIf="compacto" class="circulo" [ngClass]="classe(pior)" role="img" [attr.aria-label]="rotulo(pior)">
      <svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" /></svg>
      <mat-icon>{{ APARENCIA[pior].icone }}</mat-icon>
    </div>

    <ng-container *ngIf="!compacto">
      <div class="cabecalho">
        <strong>Atitudinal</strong>
        <div class="formatos" *ngIf="grupos.length" role="group" aria-label="Como mostrar as observações">
          <button type="button" *ngFor="let o of FORMATOS" [attr.aria-pressed]="formato === o.id" [attr.aria-label]="o.rotulo" [title]="o.rotulo"
            (click)="trocar(o.id)"><mat-icon>{{ o.icone }}</mat-icon></button>
        </div>
        <span class="etiqueta" [ngClass]="classe(dados.situacao)">
          <mat-icon>{{ APARENCIA[dados.situacao].icone }}</mat-icon> {{ rotulo(dados.situacao) }}
        </span>
      </div>
      <div class="numeros" *ngIf="grupos.length && formato === 'numeros'">
        <button type="button" *ngFor="let g of grupos" [ngClass]="classe(g.cor)" (click)="abrir(g)" [attr.aria-expanded]="aberto === g"
          [attr.aria-label]="descrever(g)">
          <strong>{{ g.registros.length }}</strong>
          <span>{{ g.rotulo }}</span>
        </button>
      </div>
      <ng-container *ngIf="formato === 'numeros' && aberto as g" [ngTemplateOutlet]="lista" [ngTemplateOutletContext]="{ $implicit: g }"></ng-container>

      <div class="niveis" *ngIf="grupos.length && formato !== 'numeros'">
        <ng-container *ngFor="let g of grupos">
          <button type="button" class="nivel" [ngClass]="classe(g.cor)" (click)="abrir(g)" [attr.aria-expanded]="aberto === g"
            [attr.aria-label]="descrever(g)">
            <span>{{ g.rotulo }}</span>
            <span class="bolinhas" *ngIf="formato === 'bolinhas'; else comprimento"><i *ngFor="let r of g.registros"></i></span>
            <ng-template #comprimento><span class="comprimento" [style.width.%]="g.registros.length / maior * 100"></span></ng-template>
            <strong>{{ g.registros.length }}</strong>
            <mat-icon>{{ aberto === g ? 'expand_less' : 'expand_more' }}</mat-icon>
          </button>
          <ng-container *ngIf="aberto === g" [ngTemplateOutlet]="lista" [ngTemplateOutletContext]="{ $implicit: g }"></ng-container>
        </ng-container>
      </div>

      <ng-template #lista let-g>
        <div class="registro" [ngClass]="classe(g.cor)">
          <div class="item" *ngFor="let r of todas ? g.registros : (g.registros | slice:0:LIMITE)">
            <span class="detalhe">{{ dataBr(r.data) }}{{ r.autor ? ' · por ' + r.autor : '' }}</span>
            <p>{{ r.descricao }}</p>
          </div>
          <button type="button" class="ver-todas" *ngIf="!todas && g.registros.length > LIMITE" (click)="todas = true">Ver todas ({{ g.registros.length }})</button>
        </div>
      </ng-template>

      <span class="explica" *ngIf="explicacao">{{ explicacao }}</span>
      <span class="detalhe">{{ registros }}<ng-container *ngIf="grupos.length && !aberto">. Toque num nível para ler</ng-container></span>

      <div class="notas" *ngIf="frequencia as f" [ngClass]="classe(f.situacao)">
        <div>
          <div class="cabecalho">
            <strong>Frequência</strong>
            <span class="etiqueta"><mat-icon>{{ APARENCIA[f.situacao].icone }}</mat-icon> {{ rotulo(f.situacao) }}</span>
          </div>
          <div class="trilho" *ngIf="f.percentual != null" role="img" [attr.aria-label]="'Presença: ' + f.percentual + '%'">
            <div class="barra" [style.width.%]="f.percentual"></div>
            <div class="media minimo"></div>
          </div>
        </div>
        <span class="detalhe">{{ presenca }}<ng-container *ngIf="f.dias && f.dias < f.minimoDias">. A cor aparece a partir de {{ f.minimoDias }} dias de chamada</ng-container></span>
        <span class="detalhe" *ngIf="f.percentual != null">O traço marca 75% de presença</span>
      </div>

      <div class="notas" *ngIf="disciplinas.length">
        <strong>Notas</strong>
        <div class="nota" *ngFor="let d of disciplinas" [ngClass]="classe(d.situacao)">
          <div class="cabecalho">
            <span>{{ d.nome }}</span>
            <span class="valor"><mat-icon>{{ APARENCIA[d.situacao].icone }}</mat-icon> {{ nota(d) }}</span>
          </div>
          <div class="trilho" role="img" [attr.aria-label]="d.nome + ': ' + nota(d) + ', ' + rotulo(d.situacao)">
            <div class="barra" [style.width.%]="(d.valor ?? 0) * 10"></div>
            <div class="media"></div>
          </div>
        </div>
        <span class="detalhe">O traço marca a média 7</span>
      </div>

      <span class="selo" *ngIf="dados.emAcompanhamento"><mat-icon>handshake</mat-icon> Em acompanhamento</span>
    </ng-container>
  `,
  styles: [`
    :host { display: block; }
    .nivel-sem_dados { --cor: var(--c-nivel-sem-dados); }
    .nivel-verde { --cor: var(--c-nivel-verde); }
    .nivel-amarelo { --cor: var(--c-nivel-amarelo); }
    .nivel-laranja { --cor: var(--c-nivel-laranja); }
    .nivel-vermelho { --cor: var(--c-nivel-vermelho); }
    mat-icon { font-size: 18px; width: 18px; height: 18px; line-height: 18px; flex: none; }
    .circulo { position: relative; width: 44px; height: 44px; flex: none; }
    svg { width: 100%; height: 100%; }
    circle { fill: none; stroke: var(--cor); stroke-width: 7; }
    .circulo mat-icon { position: absolute; inset: 0; margin: auto; color: var(--cor); }
    .cabecalho { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .etiqueta, .valor, .selo { display: inline-flex; align-items: center; gap: 4px; }
    .etiqueta mat-icon, .valor mat-icon { font-size: 14px; width: 14px; height: 14px; line-height: 14px; color: var(--cor); }
    .etiqueta { border: 1px solid var(--cor); border-radius: 16px; padding: 2px 10px; font-size: 12px; }
    .formatos { display: flex; margin-right: auto; }
    .formatos button { display: inline-flex; padding: 7px; color: var(--c-text-2); background: none; border: 0; border-radius: 6px; cursor: pointer; }
    .formatos button[aria-pressed='true'] { color: var(--c-primary); background: var(--c-primary-lt); }
    .numeros { display: flex; flex-wrap: wrap; gap: 4px; margin: 10px 0; }
    .numeros button { display: flex; flex-direction: column; align-items: center; gap: 4px; flex: 1 1 70px; max-width: 84px; padding: 4px 0;
      font: inherit; font-size: 12px; color: var(--c-text); background: none; border: 0; cursor: pointer; }
    .numeros strong { display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: 50%; font-size: 16px;
      background: color-mix(in srgb, var(--cor) 22%, transparent); border: 1px solid var(--cor); box-sizing: border-box; }
    .numeros button[aria-expanded='true'] strong { box-shadow: 0 0 0 2px var(--c-surface), 0 0 0 4px var(--cor); }
    .comprimento { height: 8px; border-radius: 4px; background: var(--cor); }
    .niveis { margin-top: 6px; }
    .nivel { display: grid; grid-template-columns: 88px 1fr auto 18px; gap: 10px; align-items: center; width: 100%; min-height: 36px; padding: 4px 0;
      font: inherit; font-size: 13px; text-align: left; color: var(--c-text); background: none; border: 0; cursor: pointer; }
    .nivel mat-icon { color: var(--c-text-2); }
    .bolinhas { display: flex; flex-wrap: wrap; gap: 6px; }
    .bolinhas i { width: 12px; height: 12px; border-radius: 50%; background: var(--cor); }
    .ver-todas { margin-top: 8px; padding: 6px 0; font: inherit; font-size: 13px; color: var(--c-primary); background: none; border: 0; cursor: pointer; }
    .registro { margin: 2px 0 10px; padding: 10px 12px; border: 1px solid var(--cor); border-radius: 8px; font-size: 13px; }
    .item + .item { margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--c-border); }
    .registro p { margin: 2px 0 0; white-space: pre-line; overflow-wrap: anywhere; }
    .explica { display: block; margin-top: 8px; font-size: 13px; }
    .detalhe { font-size: 12px; color: var(--c-text-2); }
    .notas { display: flex; flex-direction: column; gap: 10px; margin-top: 14px; }
    .valor { font-size: 13px; }
    .trilho { position: relative; height: 8px; margin-top: 4px; border-radius: 4px; background: var(--c-border); }
    .barra { height: 100%; border-radius: 4px; background: var(--cor); }
    .media { position: absolute; left: 70%; top: -3px; width: 2px; height: 14px; background: var(--c-text); }
    .media.minimo { left: 75%; }
    .selo { margin-top: 10px; font-size: 12px; color: var(--c-primary); }
  `],
})
export class AnelAcompanhamentoComponent {
  /** Trocar de aluno ou recarregar fecha a observação aberta. */
  @Input({ required: true }) set dados(d: AcompanhamentoComportamento) {
    this._dados = d;
    this.aberto = null;
    this.grupos = GRUPOS
      .map(g => ({ ...g, registros: d.registros.filter(r => r.nivel === g.nivel).reverse() }))
      .filter(g => g.registros.length);
    this.maior = Math.max(...this.grupos.map(g => g.registros.length), 1);
  }
  get dados(): AcompanhamentoComportamento { return this._dados; }
  private _dados!: AcompanhamentoComportamento;
  /** Um por nível que tem registro, do mais grave ao mais leve; dentro dele, o mais novo primeiro. */
  grupos: Grupo[] = [];
  /** Quantidade do nível com mais registros: a barra dele ocupa a linha toda. */
  maior = 1;
  aberto: Grupo | null = null;
  readonly LIMITE = 5;
  /** Mostra o nível aberto inteiro, não só as mais novas. */
  todas = false;
  @Input() aprendizagem?: AcompanhamentoAprendizagem;
  @Input() frequencia?: AcompanhamentoFrequencia;
  /** Só o círculo pequeno, para listas. */
  @Input() compacto = false;

  readonly APARENCIA = APARENCIA;
  readonly FORMATOS = FORMATOS;
  /** A escolha fica neste navegador e vale para todos os alunos. */
  formato: Formato = FORMATOS.find(o => o.id === localStorage.getItem(CHAVE_FORMATO))?.id ?? 'bolinhas';

  trocar(formato: Formato): void {
    this.formato = formato;
    localStorage.setItem(CHAVE_FORMATO, formato);
  }
  readonly dataBr = formatarDataBr;

  descrever(g: Grupo): string {
    const n = g.registros.length;
    return `${g.rotulo}: ${n} ${n === 1 ? 'observação' : 'observações'}`;
  }

  abrir(g: Grupo): void {
    this.aberto = this.aberto === g ? null : g;
    this.todas = false;
  }

  /** Qual registro levou à situação, na mesma ordem de gravidade da regra do backend. */
  get explicacao(): string {
    const d = this.dados;
    if (ORDEM.indexOf(d.situacao) < ORDEM.indexOf('AMARELO')) return '';
    const [n, um, varios] = d.situacao === 'VERMELHO' && d.urgentes ? [d.urgentes, 'registro urgente', 'registros urgentes']
      : d.situacao !== 'AMARELO' && d.preocupantes ? [d.preocupantes, 'registro preocupante', 'registros preocupantes']
      : [d.atencao, 'registro de atenção', 'registros de atenção'];
    return `${this.rotulo(d.situacao)}: ${n} ${n === 1 ? um : varios}`;
  }

  get disciplinas(): DisciplinaAcompanhada[] {
    return this.aprendizagem?.seAplica ? this.aprendizagem.disciplinas : [];
  }

  get pior(): Situacao {
    return [this.dados, ...(this.frequencia ? [this.frequencia] : []), ...this.disciplinas]
      .map(x => x.situacao)
      .reduce((a, b) => ORDEM.indexOf(b) > ORDEM.indexOf(a) ? b : a);
  }

  /** O que explica a cor: só o que pede atenção. */
  get motivos(): string[] {
    const pede = (s: Situacao) => ORDEM.indexOf(s) >= ORDEM.indexOf('AMARELO');
    const comportamento = pede(this.dados.situacao) ? [`Atitudinal: ${this.contagem}${this.autores}`] : [];
    const frequencia = this.frequencia && pede(this.frequencia.situacao) ? [`Frequência: ${this.presenca}`] : [];
    return [...comportamento, ...frequencia, ...this.disciplinas.filter(d => pede(d.situacao)).map(d => `${d.nome}: ${this.nota(d)}`)];
  }

  /** "82% de presença, 9 faltas em 50 dias (2 justificadas)" */
  get presenca(): string {
    const f = this.frequencia;
    if (!f?.dias) return 'Nenhuma chamada lançada';
    const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
    const justificadas = f.justificadas ? ` (${plural(f.justificadas, 'justificada', 'justificadas')})` : '';
    return `${f.percentual}% de presença, ${plural(f.faltas, 'falta', 'faltas')} em ${plural(f.dias, 'dia', 'dias')}${justificadas}`;
  }

  get registros(): string {
    return this.contagem
      ? `Últimos ${this.dados.dias} dias${this.autores}`
      : `Nenhum registro nos últimos ${this.dados.dias} dias`;
  }

  /** Vários olhares pesam mais que vários registros da mesma pessoa. Com um registro só, não há o que comparar. */
  private get autores(): string {
    const d = this.dados;
    if (d.urgentes + d.preocupantes + d.atencao < 2 || !d.autores) return '';
    return ` (alertas de ${d.autores} ${d.autores === 1 ? 'pessoa' : 'pessoas'})`;
  }

  private get contagem(): string {
    const d = this.dados;
    const contar = (n: number, um: string, varios: string) => n ? `${n} ${n === 1 ? um : varios}` : '';
    return [
      contar(d.urgentes, 'urgente', 'urgentes'),
      contar(d.preocupantes, 'preocupante', 'preocupantes'),
      contar(d.atencao, 'de atenção', 'de atenção'),
      contar(d.positivas, 'positivo', 'positivos'),
      contar(d.semClassificacao, 'sem classificação', 'sem classificação'),
    ].filter(Boolean).join(', ');
  }

  rotulo(situacao: Situacao): string {
    return APARENCIA[situacao].rotulo;
  }

  classe(situacao: Situacao): string {
    return 'nivel-' + situacao.toLowerCase();
  }

  // a API omite campos nulos: comparar com == null cobre ausente e nulo
  nota(d: DisciplinaAcompanhada): string {
    if (d.valor == null) return 'sem nota';
    const queda = d.emQueda && d.anterior != null ? `, caiu de ${formatar(d.anterior)}` : '';
    return `${formatar(d.valor)}${queda}`;
  }
}
