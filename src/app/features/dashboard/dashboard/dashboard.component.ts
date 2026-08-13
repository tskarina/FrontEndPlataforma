import { Component, OnInit } from '@angular/core';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { DashboardService } from '../services/dashboard.service';
import { AlunoService } from '../../../core/services/aluno.service';
import { TurmaService } from '../../../core/services/turma.service';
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
  isSecretaria = false;

  dadosSecretaria = { total: 0, ativos: 0, transferidos: 0, inativos: 0, turmas: 0 };

  constructor(
    private dashboardService: DashboardService,
    private authService: AuthService,
    private alunoService: AlunoService,
    private turmaService: TurmaService,
  ) {}

  ngOnInit(): void {
    const usuario = this.authService.getUsuarioLogado();
    if (!usuario) return;

    this.isSecretaria = usuario.role === 'SECRETARIA';

    if (this.isSecretaria) {
      this.carregarDadosSecretaria(usuario.idInstituicao);
    } else {
      this.dashboardService.resumo(usuario.idInstituicao).subscribe({
        next: d => { this.dados = d; this.carregando = false; },
        error: () => { this.carregando = false; }
      });
    }
  }

  private carregarDadosSecretaria(idInstituicao: number): void {
    forkJoin({
      alunos: this.alunoService.listar(idInstituicao),
      turmas: this.turmaService.listar(idInstituicao)
    }).subscribe({
      next: ({ alunos, turmas }) => {
        this.dadosSecretaria = {
          total: alunos.length,
          ativos: alunos.filter(a => a.statusAluno === 'ATIVO').length,
          transferidos: alunos.filter(a => a.statusAluno === 'TRANSFERIDO').length,
          inativos: alunos.filter(a => a.statusAluno === 'INATIVO').length,
          turmas: turmas.length
        };
        this.carregando = false;
      },
      error: () => { this.carregando = false; }
    });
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
