import { Component, OnInit } from '@angular/core';
import { DashboardService, Pendencia } from '../services/dashboard.service';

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

/** Ação de cada exemplo, quando não é o padrão "Ver". */
const ACOES: Record<string, string> = {
  ALUNOS_SEM_TURMA: 'Abrir',
};

/**
 * "O que fazer hoje": as pendências de quem está logado, vindas do servidor conforme o cargo.
 * Cada item mostra até 3 casos para agir direto daqui e leva à tela que resolve o resto.
 */
@Component({
  selector: 'app-o-que-fazer',
  standalone: false,
  templateUrl: './o-que-fazer.component.html',
  styleUrl: './o-que-fazer.component.scss'
})
export class OQueFazerComponent implements OnInit {

  readonly EXEMPLOS_VISIVEIS = 3;

  carregando = true;
  erro = false;
  itens: Pendencia[] = [];
  abertos = new Set<string>();
  completos = new Set<string>();

  constructor(private dashboardService: DashboardService) {}

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.carregando = true;
    this.erro = false;
    this.dashboardService.pendencias().subscribe({
      next: (r) => {
        this.itens = r.itens;
        // a primeira pendência já vem aberta
        if (this.itens.length) this.abertos.add(this.itens[0].tipo);
        this.carregando = false;
      },
      error: () => {
        this.erro = true;
        this.carregando = false;
      }
    });
  }

  get total(): number {
    return this.itens.reduce((soma, p) => soma + p.quantidade, 0);
  }

  icone(p: Pendencia): string {
    return ICONES[p.tipo] ?? 'task_alt';
  }

  acao(p: Pendencia): string {
    return ACOES[p.tipo] ?? 'Ver';
  }

  alternar(p: Pendencia): void {
    if (this.abertos.has(p.tipo)) this.abertos.delete(p.tipo);
    else this.abertos.add(p.tipo);
  }

  /** Sem tela própria, a lista cresce aqui mesmo. */
  exemplosVisiveis(p: Pendencia): number {
    return this.completos.has(p.tipo) ? p.exemplos.length : this.EXEMPLOS_VISIVEIS;
  }

  /** Quantos casos ficam de fora da lista curta. */
  restantes(p: Pendencia): number {
    return p.quantidade - Math.min(p.exemplos.length, this.EXEMPLOS_VISIVEIS);
  }
}
