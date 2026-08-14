import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { IntervencaoService } from '../../../core/services/intervencao.service';
import { ObservacaoService } from '../../../core/services/observacao.service';
import { AuthService } from '../../../core/services/auth.service';
import { IntervencaoResponse, StatusIntervencao } from '../../../core/models/intervencao.model';
import { ObservacaoResponse } from '../../../core/models/observacao.model';
import { IntervencaoDialogComponent } from '../intervencao-dialog/intervencao-dialog.component';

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
    private authService: AuthService,
    private dialog: MatDialog,
    private snack: MatSnackBar,
  ) {}

  ngOnInit(): void {
    const usuario = this.authService.getUsuarioLogado();
    if (usuario) {
      this.idInstituicao = usuario.idInstituicao;
      this.idUsuario = usuario.idUsuario;
    }
    this.carregar();
  }

  carregar(): void {
    this.carregando = true;
    this.intervencaoService.listar(this.idInstituicao).subscribe({
      next: (data) => {
        this.itens = data;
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
      ? new Date().toISOString().split('T')[0]
      : undefined;
    this.intervencaoService.atualizarStatus(item.id, { status: novoStatus, dataConclusao }).subscribe({
      next: () => {
        this.snack.open('Status atualizado!', '', { duration: 3000 });
        this.carregar();
      },
      error: () => this.snack.open('Erro ao atualizar status.', 'Fechar', { duration: 4000 })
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

  formatarData(iso: string): string {
    return new Date(iso).toLocaleDateString('pt-BR');
  }
}
