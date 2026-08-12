import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../../core/services/auth.service';
import { DashboardService } from '../services/dashboard.service';
import { DashboardResponse } from '../../../core/models/dashboard.model';

@Component({
  selector: 'app-dashboard',
  standalone: false,
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {

  dados: DashboardResponse | null = null;
  carregando = true;

  constructor(
    private dashboardService: DashboardService,
    private authService: AuthService,
  ) {}

  ngOnInit(): void {
    const usuario = this.authService.getUsuarioLogado();
    if (usuario) {
      this.dashboardService.resumo(usuario.idInstituicao).subscribe({
        next: d => { this.dados = d; this.carregando = false; },
        error: () => { this.carregando = false; }
      });
    }
  }

  get primeiroNome(): string {
    const email = this.authService.getUsuarioLogado()?.email ?? '';
    return email.split('@')[0].split('.')[0];
  }

  get dataHoje(): string {
    return new Date().toLocaleDateString('pt-BR', {
      weekday: 'long', day: 'numeric', month: 'long'
    });
  }

  readonly cards = [
    { campo: 'totalAlunos',             label: 'Alunos Ativos',            icone: 'people',           destaque: false },
    { campo: 'totalTurmas',             label: 'Turmas',                   icone: 'class',            destaque: false },
    { campo: 'totalObservacoes',        label: 'Observações',              icone: 'edit_note',        destaque: false },
    { campo: 'intervencoesPlanejadas',  label: 'Intervenções Abertas',     icone: 'healing',          destaque: true  },
    { campo: 'notificacoesNaoLidas',    label: 'Notificações',             icone: 'notifications',    destaque: true  },
  ];

  valorCard(campo: string): number {
    return (this.dados as any)?.[campo] ?? 0;
  }
}
