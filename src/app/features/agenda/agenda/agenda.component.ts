import { dataLocal } from '../../../shared/utils/datas';
import { Component, OnInit } from '@angular/core';
import { forkJoin } from 'rxjs';
import { ObservacaoService } from '../../../core/services/observacao.service';
import { IntervencaoService } from '../../../core/services/intervencao.service';
import { AuthService } from '../../../core/services/auth.service';
import { ObservacaoResponse } from '../../../core/models/observacao.model';
import { IntervencaoResponse } from '../../../core/models/intervencao.model';

interface EventoAgenda {
  id: number;
  tipo: 'observacao' | 'intervencao';
  titulo: string;
  descricao: string;
  data: string;
  categoria?: string;
  status?: string;
}

@Component({
  selector: 'app-agenda',
  standalone: false,
  templateUrl: './agenda.component.html',
  styleUrl: './agenda.component.scss',
})
export class AgendaComponent implements OnInit {
  carregando = true;
  mesSelecionado = new Date();
  diaSelecionado: Date | null = new Date();

  private observacoes: ObservacaoResponse[] = [];
  private intervencoes: IntervencaoResponse[] = [];

  eventosPorDia = new Map<string, EventoAgenda[]>();
  eventosDiaSelecionado: EventoAgenda[] = [];

  diasCalendario: { date: Date; foraDoMes: boolean }[] = [];

  constructor(
    private observacaoService: ObservacaoService,
    private intervencaoService: IntervencaoService,
    private authService: AuthService,
  ) {}

  ngOnInit(): void {
    const usuario = this.authService.getUsuarioLogado();
    if (!usuario) return;

    forkJoin({
      obs: this.observacaoService.listar(usuario.idInstituicao),
      int: this.intervencaoService.listar(usuario.idInstituicao),
    }).subscribe({
      next: ({ obs, int }) => {
        this.observacoes = obs;
        this.intervencoes = int;
        this.construirEventos();
        this.construirCalendario();
        this.selecionarDia(new Date());
        this.carregando = false;
      },
      error: () => { this.carregando = false; }
    });
  }

  private construirEventos(): void {
    this.eventosPorDia.clear();

    this.observacoes.forEach(o => {
      const chave = o.dataObservacao.substring(0, 10);
      const evento: EventoAgenda = {
        id: o.id,
        tipo: 'observacao',
        titulo: `Observação — ${o.categoria.charAt(0) + o.categoria.slice(1).toLowerCase()}`,
        descricao: o.descricao,
        data: o.dataObservacao,
        categoria: o.categoria,
      };
      const lista = this.eventosPorDia.get(chave) ?? [];
      lista.push(evento);
      this.eventosPorDia.set(chave, lista);
    });

    this.intervencoes.forEach(i => {
      const chave = i.dataIntervencao.substring(0, 10);
      const evento: EventoAgenda = {
        id: i.id,
        tipo: 'intervencao',
        titulo: `Intervenção — ${i.tipo.charAt(0) + i.tipo.slice(1).toLowerCase()}`,
        descricao: i.descricao,
        data: i.dataIntervencao,
        status: i.status,
      };
      const lista = this.eventosPorDia.get(chave) ?? [];
      lista.push(evento);
      this.eventosPorDia.set(chave, lista);
    });
  }

  construirCalendario(): void {
    this.diasCalendario = [];
    const ano = this.mesSelecionado.getFullYear();
    const mes = this.mesSelecionado.getMonth();

    const primeiroDia = new Date(ano, mes, 1);
    const ultimoDia = new Date(ano, mes + 1, 0);

    const inicioGrid = new Date(primeiroDia);
    inicioGrid.setDate(inicioGrid.getDate() - primeiroDia.getDay());

    const fimGrid = new Date(ultimoDia);
    const diasRestantes = 6 - ultimoDia.getDay();
    fimGrid.setDate(fimGrid.getDate() + diasRestantes);

    const cursor = new Date(inicioGrid);
    while (cursor <= fimGrid) {
      this.diasCalendario.push({
        date: new Date(cursor),
        foraDoMes: cursor.getMonth() !== mes,
      });
      cursor.setDate(cursor.getDate() + 1);
    }
  }

  selecionarDia(date: Date): void {
    this.diaSelecionado = date;
    const chave = this.chaveData(date);
    this.eventosDiaSelecionado = this.eventosPorDia.get(chave) ?? [];
  }

  mesAnterior(): void {
    this.mesSelecionado = new Date(this.mesSelecionado.getFullYear(), this.mesSelecionado.getMonth() - 1, 1);
    this.construirCalendario();
    this.eventosDiaSelecionado = [];
    this.diaSelecionado = null;
  }

  proximoMes(): void {
    this.mesSelecionado = new Date(this.mesSelecionado.getFullYear(), this.mesSelecionado.getMonth() + 1, 1);
    this.construirCalendario();
    this.eventosDiaSelecionado = [];
    this.diaSelecionado = null;
  }

  get tituloMes(): string {
    return this.mesSelecionado.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  }

  chaveData(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  isHoje(date: Date): boolean {
    const hoje = new Date();
    return date.toDateString() === hoje.toDateString();
  }

  isSelecionado(date: Date): boolean {
    return this.diaSelecionado?.toDateString() === date.toDateString();
  }

  temEventos(date: Date): boolean {
    return this.eventosPorDia.has(this.chaveData(date));
  }

  temObservacao(date: Date): boolean {
    return (this.eventosPorDia.get(this.chaveData(date)) ?? []).some(e => e.tipo === 'observacao');
  }

  temIntervencao(date: Date): boolean {
    return (this.eventosPorDia.get(this.chaveData(date)) ?? []).some(e => e.tipo === 'intervencao');
  }

  labelCategoria(categoria: string): string {
    const map: Record<string, string> = {
      COMPORTAMENTO: 'Comportamento',
      APRENDIZAGEM:  'Aprendizagem',
      SAUDE:         'Saúde',
    };
    return map[categoria] ?? categoria;
  }

  labelStatus(status: string): string {
    const map: Record<string, string> = {
      ABERTA:       'Aberta',
      EM_ANDAMENTO: 'Em andamento',
      CONCLUIDA:    'Concluída',
    };
    return map[status] ?? status;
  }

  formatarData(iso: string): string {
    return dataLocal(iso)!.toLocaleDateString('pt-BR', {
      weekday: 'long', day: 'numeric', month: 'long'
    });
  }

  readonly diasSemana = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
}
