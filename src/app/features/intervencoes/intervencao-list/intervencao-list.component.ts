import { formatarDataBr, hojeIso } from '../../../shared/utils/datas';
import { Component, OnInit } from '@angular/core';
import { forkJoin } from 'rxjs';
import { ActivatedRoute } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { IntervencaoService } from '../../../core/services/intervencao.service';
import { ObservacaoService } from '../../../core/services/observacao.service';
import { ComentarioService } from '../../../core/services/comentario.service';
import { AuthService } from '../../../core/services/auth.service';
import { IntervencaoResponse, StatusIntervencao } from '../../../core/models/intervencao.model';
import { ObservacaoResponse } from '../../../core/models/observacao.model';
import { ComentarioResponse } from '../../../core/models/comentario.model';
import { IntervencaoDialogComponent } from '../intervencao-dialog/intervencao-dialog.component';
import { ConfirmDialogComponent } from '../../../shared/confirm-dialog/confirm-dialog.component';

interface IntervencaoCard extends IntervencaoResponse {
  observacao?: ObservacaoResponse;
}

@Component({
  selector: 'app-intervencao-list',
  standalone: false,
  templateUrl: './intervencao-list.component.html',
  styleUrl: './intervencao-list.component.scss'
})
export class IntervencaoListComponent implements OnInit {
  itens: IntervencaoCard[] = [];
  filtradas: IntervencaoCard[] = [];
  carregando = true;
  filtroStatus = '';

  comentariosMap: Record<number, ComentarioResponse[]> = {};
  comentariosAbertos: Record<number, boolean> = {};
  comentariosCarregando: Record<number, boolean> = {};
  enviandoComentario: Record<number, boolean> = {};

  private idInstituicao!: number;
  idUsuario!: number;

  statusOpcoes = [
    { valor: '', label: 'Todas' },
    { valor: 'ABERTA', label: 'Abertas' },
    { valor: 'EM_ANDAMENTO', label: 'Em andamento' },
    { valor: 'CONCLUIDA', label: 'Concluídas' },
  ];

  constructor(
    private intervencaoService: IntervencaoService,
    private obsService: ObservacaoService,
    private comentarioService: ComentarioService,
    private authService: AuthService,
    private route: ActivatedRoute,
    private dialog: MatDialog,
    private snack: MatSnackBar,
  ) {}

  ngOnInit(): void {
    const usuario = this.authService.getUsuarioLogado();
    if (usuario) {
      this.idInstituicao = usuario.idInstituicao;
      this.idUsuario = usuario.idUsuario;
    }
    const status = this.route.snapshot.queryParamMap.get('status');
    if (status) { this.filtroStatus = status; }
    this.carregar();
  }

  carregar(): void {
    this.carregando = true;
    forkJoin({
      intervencoes: this.intervencaoService.listar(this.idInstituicao),
      observacoes: this.obsService.listar(this.idInstituicao),
    }).subscribe({
      next: ({ intervencoes, observacoes }) => {
        const obsPorId = new Map(observacoes.map(o => [o.id, o]));
        this.itens = intervencoes.map(i => ({ ...i, observacao: obsPorId.get(i.idObservacao) }));
        this.aplicarFiltro();
        this.carregando = false;
      },
      error: () => {
        this.snack.open('Erro ao carregar intervenções.', 'Fechar', { duration: 4000 });
        this.carregando = false;
      }
    });
  }

  aplicarFiltro(): void {
    this.filtradas = this.filtroStatus
      ? this.itens.filter(i => i.status === this.filtroStatus)
      : [...this.itens];
  }

  onFiltroStatus(valor: string): void {
    this.filtroStatus = valor;
    this.aplicarFiltro();
  }

  abrirDialog(): void {
    const ref = this.dialog.open(IntervencaoDialogComponent, {
      width: '560px',
      data: { idInstituicao: this.idInstituicao, idUsuario: this.idUsuario }
    });
    ref.afterClosed().subscribe(criada => {
      if (criada) this.carregar();
    });
  }

  atualizarStatus(item: IntervencaoCard, novoStatus: StatusIntervencao): void {
    const dataConclusao = novoStatus === 'CONCLUIDA'
      ? hojeIso()
      : undefined;
    this.intervencaoService.atualizarStatus(item.id, { status: novoStatus, dataConclusao }).subscribe({
      next: () => {
        this.snack.open('Status atualizado!', '', { duration: 3000 });
        this.carregar();
      },
      error: () => this.snack.open('Erro ao atualizar status.', 'Fechar', { duration: 4000 })
    });
  }

  excluirIntervencao(item: IntervencaoCard): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      width: '360px',
      data: {
        titulo: 'Excluir intervenção',
        mensagem: 'Essa ação não pode ser desfeita. Deseja continuar?',
        labelConfirmar: 'Excluir'
      }
    });
    ref.afterClosed().subscribe(confirmado => {
      if (!confirmado) return;
      this.intervencaoService.excluir(item.id).subscribe({
        next: () => {
          this.snack.open('Intervenção excluída.', '', { duration: 3000 });
          this.carregar();
        },
        error: () => this.snack.open('Erro ao excluir.', 'Fechar', { duration: 4000 })
      });
    });
  }

  labelTipo(tipo: string): string {
    return tipo === 'IMEDIATA' ? 'Imediata' : 'Planejada';
  }

  labelStatus(status: string): string {
    const m: Record<string, string> = {
      ABERTA: 'Aberta', EM_ANDAMENTO: 'Em andamento', CONCLUIDA: 'Concluída'
    };
    return m[status] ?? status;
  }

  classeStatus(status: string): string {
    return status === 'ABERTA' ? 'status-aberta'
      : status === 'EM_ANDAMENTO' ? 'status-andamento'
      : 'status-concluida';
  }

  /** "Ana Beatriz", "Ana e Bruno" ou "Turma toda" — de quem é a intervenção. */
  sobreQuem(item: IntervencaoCard): string {
    const obs = item.observacao;
    if (!obs) return '';
    if (obs.escopo === 'TURMA') return 'Turma toda';
    const nomes = obs.sujeitos.map(s => s.nomeAluno).filter(n => !!n);
    return nomes.join(', ');
  }

  formatarData(iso: string): string {
    return formatarDataBr(iso);
  }

  formatarDataHora(iso: string): string {
    return new Date(iso).toLocaleString('pt-BR', {
      day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
    });
  }

  toggleComentarios(item: IntervencaoCard): void {
    this.comentariosAbertos[item.id] = !this.comentariosAbertos[item.id];
    if (this.comentariosAbertos[item.id] && !this.comentariosMap[item.id]) {
      this.carregarComentarios(item.id);
    }
  }

  carregarComentarios(id: number): void {
    this.comentariosCarregando[id] = true;
    this.comentarioService.listarPorIntervencao(id).subscribe({
      next: lista => { this.comentariosMap[id] = lista; this.comentariosCarregando[id] = false; },
      error: () => { this.comentariosCarregando[id] = false; }
    });
  }

  contarComentarios(id: number): number {
    return (this.comentariosMap[id] ?? []).length;
  }

  adicionarComentario(item: IntervencaoCard, input: HTMLTextAreaElement): void {
    const texto = input.value.trim();
    if (!texto) return;
    this.enviandoComentario[item.id] = true;
    this.comentarioService.criar({
      idInstituicao: this.idInstituicao,
      idUsuario: this.idUsuario,
      idIntervencao: item.id,
      texto
    }).subscribe({
      next: novo => {
        this.comentariosMap[item.id] = [...(this.comentariosMap[item.id] ?? []), novo];
        input.value = '';
        this.enviandoComentario[item.id] = false;
      },
      error: () => { this.enviandoComentario[item.id] = false; }
    });
  }
}
