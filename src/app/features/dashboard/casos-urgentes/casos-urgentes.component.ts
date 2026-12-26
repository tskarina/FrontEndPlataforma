import { Component, OnInit } from '@angular/core';
import { CasoUrgente, DashboardService } from '../services/dashboard.service';

/**
 * "Casos urgentes", só no painel da direção: quem teve registro urgente e o que está sendo feito.
 * Não mostra o texto da observação, porque o painel fica aberto na tela.
 */
@Component({
  selector: 'app-casos-urgentes',
  standalone: false,
  templateUrl: './casos-urgentes.component.html',
  styleUrl: './casos-urgentes.component.scss'
})
export class CasosUrgentesComponent implements OnInit {

  readonly VISIVEIS = 5;

  carregando = true;
  erro = false;
  todos = false;
  casos: CasoUrgente[] = [];

  constructor(private dashboardService: DashboardService) {}

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.carregando = true;
    this.erro = false;
    this.dashboardService.casosUrgentes().subscribe({
      next: casos => { this.casos = casos; this.carregando = false; },
      error: () => { this.erro = true; this.carregando = false; }
    });
  }

  quando(c: CasoUrgente): string {
    if (c.dias <= 0) return 'hoje';
    return c.dias === 1 ? 'há 1 dia' : `há ${c.dias} dias`;
  }

  andamento(c: CasoUrgente): string {
    const prazo = c.prazo ? c.prazo.substring(8, 10) + '/' + c.prazo.substring(5, 7) : '';
    switch (c.andamento) {
      case 'SEM_INTERVENCAO': return 'Sem intervenção';
      case 'NAO_RESOLVEU': return 'Não resolveu';
      case 'PRAZO_VENCIDO': return `Prazo vencido em ${prazo}`;
      case 'ABERTA': return 'Intervenção aberta' + (prazo ? `, prazo ${prazo}` : ', sem prazo');
      default: return 'Intervenção em andamento' + (prazo ? `, prazo ${prazo}` : ', sem prazo');
    }
  }

  icone(c: CasoUrgente): string {
    if (c.andamento === 'SEM_INTERVENCAO') return 'priority_high';
    if (c.andamento === 'NAO_RESOLVEU') return 'replay';
    return c.andamento === 'PRAZO_VENCIDO' ? 'event_busy' : 'handshake';
  }

  parado(c: CasoUrgente): boolean {
    return ['SEM_INTERVENCAO', 'NAO_RESOLVEU', 'PRAZO_VENCIDO'].includes(c.andamento);
  }
}
