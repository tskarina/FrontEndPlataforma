import { dataLocal } from '../../../shared/utils/datas';
import { labelSerie } from '../../../shared/utils/rotulos';
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { DashboardService } from '../services/dashboard.service';
import { AlunoService } from '../../../core/services/aluno.service';
import { TurmaService } from '../../../core/services/turma.service';
import { ObservacaoService } from '../../../core/services/observacao.service';
import { IntervencaoService } from '../../../core/services/intervencao.service';
import { DashboardResponse } from '../../../core/models/dashboard.model';
import { NotificacoesPanelComponent } from '../../../layout/notificacoes-panel/notificacoes-panel.component';

interface TurmaSummary {
  id: number;
  nome: string;
  serie: string;
  numAtivos: number;
  numObs: number;
  numIntervAbertas: number;
}

@Component({
  selector: 'app-dashboard',
  standalone: false,
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {

  readonly labelSerie = labelSerie;

  dados: DashboardResponse | null = null;
  carregando = true;
  isSecretaria = false;
  isProfessor = false;
  isDiretor = false;
  idInstituicao: number | null = null;

  dadosSecretaria = { total: 0, ativos: 0, transferidos: 0, inativos: 0, turmas: 0 };
  mesesGrafico: { mes: string; count: number }[] = [];
  maxGrafico = 1;

  dadosDiretor = { totalAlunos: 0, totalTurmas: 0, totalObs: 0, intervAbertas: 0 };
  turmaSummaries: TurmaSummary[] = [];
  trendsMeses: { mes: string; obs: number; interv: number }[] = [];
  maxTrend = 1;

  isCoordenador = false;
  dadosCoordenador = { totalAlunos: 0, totalObs: 0, intervAbertas: 0, intervAndamento: 0 };
  obsCategoria: { label: string; count: number; pct: number; cor: string }[] = [];
  turmaSummariesCoord: TurmaSummary[] = [];

  isOrientador = false;
  dadosOrientador = { alunosComInterv: 0, intervAbertas: 0, intervAndamento: 0, intervConcluidas: 0 };
  alunosPrioritarios: { id: number; nome: string; turma: string; numObs: number; intervAbertas: number; intervAndamento: number }[] = [];
  intervStatus: { label: string; count: number; pct: number; cor: string }[] = [];

  /** Indicador da coordenação e orientação (não é tarefa do dia). */
  readonly DIAS_SEM_OBSERVACAO = 30;
  readonly SEM_OBSERVACAO_VISIVEIS = 8;
  semObservacao: { id: number; nome: string; turma: string }[] = [];

  constructor(
    private dashboardService: DashboardService,
    private authService: AuthService,
    private alunoService: AlunoService,
    private turmaService: TurmaService,
    private observacaoService: ObservacaoService,
    private intervencaoService: IntervencaoService,
    private router: Router,
    private dialog: MatDialog,
  ) {}

  ngOnInit(): void {
    const usuario = this.authService.getUsuarioLogado();
    if (!usuario) return;

    this.idInstituicao = usuario.idInstituicao;
    this.isSecretaria = usuario.role === 'SECRETARIA';
    this.isProfessor = usuario.role === 'PROFESSOR';
    this.isDiretor = usuario.role === 'DIRETOR';
    this.isCoordenador = usuario.role === 'COORDENADOR';
    this.isOrientador  = usuario.role === 'ORIENTADOR';

    if (this.isSecretaria) {
      this.carregarDadosSecretaria(usuario.idInstituicao);
    } else if (this.isDiretor) {
      this.carregarDadosDiretor(usuario.idInstituicao);
    } else if (this.isCoordenador) {
      this.carregarDadosCoordenador(usuario.idInstituicao);
    } else if (this.isOrientador) {
      this.carregarDadosOrientador(usuario.idInstituicao);
    } else {
      this.dashboardService.resumo(usuario.idInstituicao).subscribe({
        next: d => { this.dados = d; this.carregando = false; },
        error: () => { this.carregando = false; }
      });
    }
  }

  /**
   * Alunos ativos, com turma, sem observação nos últimos 30 dias. Conta a observação
   * individual e a da turma inteira.
   */
  private calcularSemObservacao(
    alunos: { id: number; nomeAluno: string; statusAluno: string; idTurma?: number | null }[],
    observacoes: { idTurma: number; escopo: string; dataObservacao: string; sujeitos: { idAluno: number }[] }[],
    turmas: { id: number; nomeTurma: string }[],
  ): void {
    const limite = new Date();
    limite.setHours(0, 0, 0, 0);
    limite.setDate(limite.getDate() - this.DIAS_SEM_OBSERVACAO);
    const recentes = observacoes.filter(o => dataLocal(o.dataObservacao)! >= limite);
    const nomeTurma = new Map(turmas.map(t => [t.id, t.nomeTurma]));

    this.semObservacao = alunos
      .filter(a => a.statusAluno === 'ATIVO' && !!a.idTurma)
      .filter(a => !recentes.some(o => o.escopo === 'TURMA'
        ? o.idTurma === a.idTurma
        : o.sujeitos.some(s => s.idAluno === a.id)))
      .map(a => ({ id: a.id, nome: a.nomeAluno, turma: nomeTurma.get(a.idTurma!) ?? '—' }))
      .sort((a, b) => a.turma.localeCompare(b.turma) || a.nome.localeCompare(b.nome));
  }

  private carregarDadosOrientador(idInstituicao: number): void {
    forkJoin({
      turmas:       this.turmaService.listar(idInstituicao),
      alunos:       this.alunoService.listar(idInstituicao),
      observacoes:  this.observacaoService.listar(idInstituicao),
      intervencoes: this.intervencaoService.listar(idInstituicao),
    }).subscribe({
      next: ({ turmas, alunos, observacoes, intervencoes }) => {
        this.calcularSemObservacao(alunos, observacoes, turmas);
        const turmaById = new Map(turmas.map(t => [t.id, t.nomeTurma]));
        const obsById   = new Map(observacoes.map(o => [o.id, o]));

        const stats = new Map<number, { nome: string; turma: string; numObs: number; intervAbertas: number; intervAndamento: number }>();
        alunos.filter(a => a.statusAluno === 'ATIVO').forEach(a => {
          stats.set(a.id, {
            nome: a.nomeAluno,
            turma: a.idTurma ? (turmaById.get(a.idTurma) ?? '—') : '—',
            numObs: 0, intervAbertas: 0, intervAndamento: 0,
          });
        });

        observacoes.forEach(o => o.sujeitos.forEach(s => {
          const st = stats.get(s.idAluno);
          if (st) st.numObs++;
        }));

        intervencoes.forEach(i => {
          const obs = obsById.get(i.idObservacao);
          if (!obs) return;
          const prot = obs.sujeitos.find(s => s.papel === 'PROTAGONISTA') ?? obs.sujeitos[0];
          if (!prot) return;
          const st = stats.get(prot.idAluno);
          if (!st) return;
          if (i.status === 'ABERTA')       st.intervAbertas++;
          else if (i.status === 'EM_ANDAMENTO') st.intervAndamento++;
        });

        this.dadosOrientador = {
          alunosComInterv:  [...stats.values()].filter(s => s.intervAbertas + s.intervAndamento > 0).length,
          intervAbertas:    intervencoes.filter(i => i.status === 'ABERTA').length,
          intervAndamento:  intervencoes.filter(i => i.status === 'EM_ANDAMENTO').length,
          intervConcluidas: intervencoes.filter(i => i.status === 'CONCLUIDA').length,
        };

        this.alunosPrioritarios = [...stats.entries()]
          .map(([id, s]) => ({ id, ...s }))
          .filter(a => a.intervAbertas + a.intervAndamento + a.numObs > 0)
          .sort((a, b) =>
            (b.intervAbertas * 3 + b.intervAndamento * 2 + b.numObs) -
            (a.intervAbertas * 3 + a.intervAndamento * 2 + a.numObs))
          .slice(0, 10);

        const total = intervencoes.length || 1;
        this.intervStatus = [
          { label: 'Abertas',      count: this.dadosOrientador.intervAbertas,    pct: this.dadosOrientador.intervAbertas    / total * 100, cor: '#e67e22' },
          { label: 'Em andamento', count: this.dadosOrientador.intervAndamento,  pct: this.dadosOrientador.intervAndamento  / total * 100, cor: '#3b82f6' },
          { label: 'Concluídas',   count: this.dadosOrientador.intervConcluidas, pct: this.dadosOrientador.intervConcluidas / total * 100, cor: '#22c55e' },
        ];

        this.carregando = false;
      },
      error: () => { this.carregando = false; }
    });
  }

  private carregarDadosCoordenador(idInstituicao: number): void {
    forkJoin({
      turmas:       this.turmaService.listar(idInstituicao),
      alunos:       this.alunoService.listar(idInstituicao),
      observacoes:  this.observacaoService.listar(idInstituicao),
      intervencoes: this.intervencaoService.listar(idInstituicao),
    }).subscribe({
      next: ({ turmas, alunos, observacoes, intervencoes }) => {
        this.calcularSemObservacao(alunos, observacoes, turmas);
        const obsParaTurma = new Map<number, number>(observacoes.map(o => [o.id, o.idTurma]));

        this.dadosCoordenador = {
          totalAlunos:    alunos.filter(a => a.statusAluno === 'ATIVO').length,
          totalObs:       observacoes.length,
          intervAbertas:  intervencoes.filter(i => i.status === 'ABERTA').length,
          intervAndamento: intervencoes.filter(i => i.status === 'EM_ANDAMENTO').length,
        };

        const cats = ['COMPORTAMENTO', 'APRENDIZAGEM', 'SAUDE'] as const;
        const catLabels: Record<string, string> = { COMPORTAMENTO: 'Comportamento', APRENDIZAGEM: 'Aprendizagem', SAUDE: 'Saúde' };
        const catCores:  Record<string, string> = { COMPORTAMENTO: '#f59e0b', APRENDIZAGEM: 'var(--c-primary)', SAUDE: '#22c55e' };
        const counts = cats.map(c => observacoes.filter(o => o.categoria === c).length);
        const maxCat = Math.max(...counts, 1);
        this.obsCategoria = cats.map((c, i) => ({
          label: catLabels[c],
          count: counts[i],
          pct:   counts[i] / maxCat * 100,
          cor:   catCores[c],
        }));

        this.turmaSummariesCoord = turmas.map(t => ({
          id:               t.id,
          nome:             t.nomeTurma,
          serie:            t.serie,
          numAtivos:        alunos.filter(a => a.idTurma === t.id && a.statusAluno === 'ATIVO').length,
          numObs:           observacoes.filter(o => o.idTurma === t.id).length,
          numIntervAbertas: intervencoes.filter(i => i.status !== 'CONCLUIDA' && obsParaTurma.get(i.idObservacao) === t.id).length,
        })).sort((a, b) => b.numIntervAbertas - a.numIntervAbertas || b.numObs - a.numObs);

        this.carregando = false;
      },
      error: () => { this.carregando = false; }
    });
  }

  private carregarDadosDiretor(idInstituicao: number): void {
    forkJoin({
      turmas:       this.turmaService.listar(idInstituicao),
      alunos:       this.alunoService.listar(idInstituicao),
      observacoes:  this.observacaoService.listar(idInstituicao),
      intervencoes: this.intervencaoService.listar(idInstituicao),
    }).subscribe({
      next: ({ turmas, alunos, observacoes, intervencoes }) => {
        const obsParaTurma = new Map<number, number>(observacoes.map(o => [o.id, o.idTurma]));

        this.dadosDiretor = {
          totalAlunos:  alunos.filter(a => a.statusAluno === 'ATIVO').length,
          totalTurmas:  turmas.length,
          totalObs:     observacoes.length,
          intervAbertas: intervencoes.filter(i => i.status === 'ABERTA').length,
        };

        this.turmaSummaries = turmas.map(t => ({
          id:              t.id,
          nome:            t.nomeTurma,
          serie:           t.serie,
          numAtivos:       alunos.filter(a => a.idTurma === t.id && a.statusAluno === 'ATIVO').length,
          numObs:          observacoes.filter(o => o.idTurma === t.id).length,
          numIntervAbertas: intervencoes.filter(i => i.status === 'ABERTA' && obsParaTurma.get(i.idObservacao) === t.id).length,
        })).sort((a, b) => b.numIntervAbertas - a.numIntervAbertas || b.numObs - a.numObs);

        this.computarTrends(observacoes.map(o => o.dataObservacao), intervencoes.map(i => i.dataIntervencao));
        this.carregando = false;
      },
      error: () => { this.carregando = false; }
    });
  }

  private computarTrends(datasObs: string[], datasInt: string[]): void {
    const now = new Date();
    const meses: { key: string; mes: string; obs: number; interv: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      meses.push({
        key,
        mes: d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
        obs: 0,
        interv: 0,
      });
    }
    datasObs.forEach(iso => {
      const key = iso.substring(0, 7);
      const m = meses.find(x => x.key === key);
      if (m) m.obs++;
    });
    datasInt.forEach(iso => {
      const key = iso.substring(0, 7);
      const m = meses.find(x => x.key === key);
      if (m) m.interv++;
    });
    this.trendsMeses = meses;
    this.maxTrend = Math.max(...meses.map(m => Math.max(m.obs, m.interv)), 1);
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
        this.computarGrafico(alunos.map(a => a.criadoEm).filter(Boolean) as string[]);
        this.carregando = false;
      },
      error: () => { this.carregando = false; }
    });
  }

  private computarGrafico(datas: string[]): void {
    const counts: Record<string, number> = {};
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      counts[key] = 0;
    }
    datas.forEach(iso => {
      const d = dataLocal(iso)!;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (key in counts) counts[key]++;
    });
    this.mesesGrafico = Object.entries(counts).map(([key, count]) => ({
      mes: new Date(key + '-02').toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
      count,
    }));
    this.maxGrafico = Math.max(...this.mesesGrafico.map(m => m.count), 1);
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

  readonly cards: { campo: string; label: string; icone: string; destaque: boolean; rota?: string; qp?: any; acao?: string }[] = [
    { campo: 'totalAlunos',            label: 'Alunos ativos',        icone: 'people',        destaque: false, rota: '/alunos' },
    { campo: 'totalTurmas',            label: 'Turmas',               icone: 'class',         destaque: false, rota: '/turmas' },
    { campo: 'totalObservacoes',       label: 'Observações',          icone: 'edit_note',     destaque: false, rota: '/observacoes' },
    { campo: 'intervencoesPlanejadas', label: 'Intervenções abertas', icone: 'healing',       destaque: true,  rota: '/intervencoes', qp: { status: 'ABERTA' } },
    { campo: 'notificacoesNaoLidas',   label: 'Notificações',         icone: 'notifications', destaque: true,  acao: 'notif' },
  ];

  valorCard(campo: string): number {
    return (this.dados as any)?.[campo] ?? 0;
  }

  /** Abre a lista certa já filtrada (cards e linhas clicáveis do painel). */
  ir(rota: string, queryParams: Record<string, string | number> = {}): void {
    this.router.navigate([rota], { queryParams });
  }

  navegarCard(card: { rota?: string; qp?: any; acao?: string }): void {
    if (card.acao === 'notif') { this.abrirNotificacoes(); return; }
    if (card.rota) this.router.navigate([card.rota], { queryParams: card.qp });
  }

  abrirNotificacoes(): void {
    this.dialog.open(NotificacoesPanelComponent, {
      panelClass: 'busca-global-panel',
      maxWidth: '480px',
      width: '92vw',
    });
  }
}
