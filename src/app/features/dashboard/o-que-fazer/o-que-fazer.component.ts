import { Component, Input, OnInit } from '@angular/core';
import { DashboardService, ExemploPendencia, Pendencia } from '../services/dashboard.service';

/** Ícone de cada tipo de pendência. */
const ICONES: Record<string, string> = {
  COMENTARIOS_DE_COLEGAS: 'forum',
  OBSERVACOES_DE_COLEGAS: 'visibility',
  ALUNOS_EM_PRIORIDADE: 'priority_high',
  RETORNOS_FAMILIA: 'family_restroom',
  INTERVENCOES_VENCIDAS: 'event_busy',
  INTERVENCOES_PARADAS: 'hourglass_bottom',
  TURMAS_SEM_PROFESSOR: 'person_off',
  ALUNOS_SEM_TURMA: 'group_off',
  PEDIDOS_SENHA: 'key',
  CONVITES_VENCENDO: 'schedule_send',
};

/** Rótulo curto de cada tipo, para os cards (o título do servidor já traz o número). */
const ROTULOS: Record<string, string> = {
  COMENTARIOS_DE_COLEGAS: 'Comentários de colegas',
  OBSERVACOES_DE_COLEGAS: 'Observações de colegas',
  ALUNOS_EM_PRIORIDADE: '“Agir agora” sem intervenção',
  RETORNOS_FAMILIA: 'Retornos para a família',
  INTERVENCOES_VENCIDAS: 'Intervenções vencidas',
  INTERVENCOES_PARADAS: 'Intervenções paradas',
  TURMAS_SEM_PROFESSOR: 'Turmas sem professor',
  ALUNOS_SEM_TURMA: 'Alunos sem turma',
  PEDIDOS_SENHA: 'Pedidos de nova senha',
  CONVITES_VENCENDO: 'Convites vencendo',
};

/** Ação de cada exemplo, quando não é o padrão "Ver". */
const ACOES: Record<string, string> = {
  ALUNOS_SEM_TURMA: 'Abrir',
};

/** Botão principal do modo foco: diz para onde leva. */
const ACOES_FOCO: Record<string, string> = {
  COMENTARIOS_DE_COLEGAS: 'Ler comentário',
  OBSERVACOES_DE_COLEGAS: 'Ler observação',
  RETORNOS_FAMILIA: 'Abrir perfil do aluno',
  INTERVENCOES_VENCIDAS: 'Abrir intervenções',
  INTERVENCOES_PARADAS: 'Abrir intervenções',
};

/** Como o bloco aparece: um caso por vez, cards com número ou lista recolhível. */
export type ModoOQueFazer = 'foco' | 'cards' | 'lista';

/** Um caso da fila do modo foco, com a pendência de onde veio. */
interface CasoFila {
  pendencia: Pendencia;
  exemplo: ExemploPendencia;
}

const CHAVE_MODO = 'oqf_modo';
const CHAVE_VISTOS = 'oqf_vistos';

/**
 * "O que fazer hoje": as pendências de quem está logado, vindas do servidor conforme o cargo.
 * O cargo escolhe o modelo: o professor vê um caso por vez (e pode trocar para a lista);
 * a gestão vê cards com o volume de cada assunto e, embaixo, os casos do card escolhido.
 */
@Component({
  selector: 'app-o-que-fazer',
  standalone: false,
  templateUrl: './o-que-fazer.component.html',
  styleUrl: './o-que-fazer.component.scss'
})
export class OQueFazerComponent implements OnInit {

  /** Modelo inicial vindo do cargo. */
  @Input() modo: ModoOQueFazer = 'lista';

  readonly EXEMPLOS_VISIVEIS = 3;

  carregando = true;
  erro = false;
  itens: Pendencia[] = [];
  abertos = new Set<string>();
  completos = new Set<string>();

  /** Modo foco: fila de casos e posição atual. */
  fila: CasoFila[] = [];
  posicao = 0;
  /** Só quem começa no modo foco pode alternar com a lista; a escolha fica neste navegador. */
  podeAlternar = false;

  /** Modo cards: o card cujos casos aparecem embaixo. */
  selecionado: string | null = null;

  constructor(private dashboardService: DashboardService) {}

  ngOnInit(): void {
    if (this.modo === 'foco') {
      this.podeAlternar = true;
      if (localStorage.getItem(CHAVE_MODO) === 'lista') this.modo = 'lista';
    }
    this.carregar();
  }

  carregar(): void {
    this.carregando = true;
    this.erro = false;
    this.dashboardService.pendencias().subscribe({
      next: (r) => {
        this.itens = r.itens;
        // a primeira pendência já vem aberta (lista) ou escolhida (cards)
        if (this.itens.length) {
          this.abertos.add(this.itens[0].tipo);
          this.selecionado = this.itens[0].tipo;
        }
        this.montarFila();
        this.carregando = false;
      },
      error: () => {
        this.erro = true;
        this.carregando = false;
      }
    });
  }

  /** Junta os casos numa fila só (o servidor já manda as urgentes primeiro) e para no primeiro ainda não visto. */
  private montarFila(): void {
    this.fila = this.itens.flatMap(p => p.exemplos.map(e => ({ pendencia: p, exemplo: e })));
    const vistos = this.lerVistos();
    const primeiro = this.fila.findIndex(c => !vistos.has(this.chave(c)));
    this.posicao = primeiro === -1 ? this.fila.length : primeiro;
  }

  private chave(c: CasoFila): string {
    return `${c.pendencia.tipo}:${c.exemplo.id}`;
  }

  private lerVistos(): Set<string> {
    return new Set((sessionStorage.getItem(CHAVE_VISTOS) ?? '').split(',').filter(Boolean));
  }

  // ── Modo foco ──────────────────────────────────────────

  get casoAtual(): CasoFila | null {
    return this.fila[this.posicao] ?? null;
  }

  get filaTerminada(): boolean {
    return this.fila.length > 0 && this.posicao >= this.fila.length;
  }

  /** Lembra o caso enquanto a aba estiver aberta: quem abre um e volta ao painel continua do próximo. */
  marcarVisto(c: CasoFila): void {
    sessionStorage.setItem(CHAVE_VISTOS, [...this.lerVistos().add(this.chave(c))].join(','));
  }

  pular(c: CasoFila): void {
    this.marcarVisto(c);
    this.posicao++;
  }

  voltar(): void {
    if (this.posicao > 0) this.posicao--;
  }

  recomecar(): void {
    sessionStorage.removeItem(CHAVE_VISTOS);
    this.posicao = 0;
  }

  acaoFoco(p: Pendencia): string {
    return ACOES_FOCO[p.tipo] ?? this.acao(p);
  }

  /** Casos que existem além dos da fila (o servidor manda só alguns de cada tipo). */
  get alemDaFila(): number {
    return Math.max(0, this.total - this.fila.length);
  }

  alternarModo(): void {
    this.modo = this.modo === 'foco' ? 'lista' : 'foco';
    localStorage.setItem(CHAVE_MODO, this.modo);
  }

  // ── Modo cards ─────────────────────────────────────────

  get itemSelecionado(): Pendencia | null {
    return this.itens.find(p => p.tipo === this.selecionado) ?? null;
  }

  selecionar(p: Pendencia): void {
    this.selecionado = p.tipo;
  }

  // ── Comuns ─────────────────────────────────────────────

  get total(): number {
    return this.itens.reduce((soma, p) => soma + p.quantidade, 0);
  }

  icone(p: Pendencia): string {
    return ICONES[p.tipo] ?? 'task_alt';
  }

  rotulo(p: Pendencia): string {
    return ROTULOS[p.tipo] ?? p.titulo;
  }

  acao(p: Pendencia): string {
    return ACOES[p.tipo] ?? 'Ver';
  }

  alternar(p: Pendencia): void {
    if (this.abertos.has(p.tipo)) this.abertos.delete(p.tipo);
    else this.abertos.add(p.tipo);
  }

  /** Os casos à mostra. Sem tela própria, a lista cresce aqui mesmo. */
  exemplosVisiveis(p: Pendencia): ExemploPendencia[] {
    return this.completos.has(p.tipo) ? p.exemplos : p.exemplos.slice(0, this.EXEMPLOS_VISIVEIS);
  }

  /** Quantos casos ficam de fora da lista curta. */
  restantes(p: Pendencia): number {
    return p.quantidade - Math.min(p.exemplos.length, this.EXEMPLOS_VISIVEIS);
  }
}
