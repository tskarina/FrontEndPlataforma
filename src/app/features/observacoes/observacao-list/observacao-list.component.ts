import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ObservacaoService } from '../../../core/services/observacao.service';
import { AuthService } from '../../../core/services/auth.service';
import { ObservacaoResponse } from '../../../core/models/observacao.model';
import { ObservacaoDialogComponent } from '../observacao-dialog/observacao-dialog.component';

@Component({
  selector: 'app-observacao-list',
  standalone: false,
  templateUrl: './observacao-list.component.html',
  styleUrl: './observacao-list.component.scss'
})
export class ObservacaoListComponent implements OnInit {
  observacoes: ObservacaoResponse[] = [];
  filtradas: ObservacaoResponse[] = [];
  carregando = true;
  busca = '';
  categoriaFiltro = '';
  filtroMinhas = false;
  filtroAlunoId: number | null = null;
  filtroAlunoNome: string | null = null;

  categorias = [
    { valor: '', label: 'Todas' },
    { valor: 'COMPORTAMENTO', label: 'Comportamento' },
    { valor: 'APRENDIZAGEM', label: 'Aprendizagem' },
    { valor: 'SAUDE', label: 'Saúde' },
  ];

  private idInstituicao!: number;
  idUsuario!: number;

  constructor(
    private obsService: ObservacaoService,
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router,
    private dialog: MatDialog,
    private snack: MatSnackBar
  ) {}

  ngOnInit(): void {
    const usuario = this.authService.getUsuarioLogado();
    if (usuario) {
      this.idInstituicao = usuario.idInstituicao;
      this.idUsuario = usuario.idUsuario;
    }

    const params = this.route.snapshot.queryParamMap;
    if (params.get('filtroAluno')) {
      this.filtroAlunoId = Number(params.get('filtroAluno'));
      this.filtroAlunoNome = params.get('nomeAluno');
    }

    this.carregar();

    if (params.get('novaObservacao') === 'true') {
      const idAluno = params.get('idAluno') ? Number(params.get('idAluno')) : undefined;
      setTimeout(() => this.abrirDialog(idAluno), 300);
    }
  }

  carregar(): void {
    this.carregando = true;
    this.obsService.listar(this.idInstituicao, this.categoriaFiltro || undefined).subscribe({
      next: (data) => {
        this.observacoes = data;
        this.aplicarFiltro();
        this.carregando = false;
      },
      error: () => {
        this.snack.open('Erro ao carregar observações.', 'Fechar', { duration: 4000 });
        this.carregando = false;
      }
    });
  }

  aplicarFiltro(): void {
    const termo = this.busca.toLowerCase();
    this.filtradas = this.observacoes.filter(o => {
      if (this.filtroAlunoId !== null) {
        const temAluno = o.sujeitos.some(s => s.idAluno === this.filtroAlunoId);
        if (!temAluno) return false;
      }
      if (this.filtroMinhas && o.idUsuario !== this.idUsuario) return false;
      if (termo) {
        return o.descricao.toLowerCase().includes(termo) ||
          o.sujeitos.some(s => s.nomeAluno?.toLowerCase().includes(termo));
      }
      return true;
    });
  }

  onBusca(valor: string): void {
    this.busca = valor;
    this.aplicarFiltro();
  }

  onCategoria(valor: string): void {
    this.categoriaFiltro = valor;
    this.carregar();
  }

  toggleMinhas(): void {
    this.filtroMinhas = !this.filtroMinhas;
    this.aplicarFiltro();
  }

  limparFiltroAluno(): void {
    this.filtroAlunoId = null;
    this.filtroAlunoNome = null;
    this.router.navigate([], { queryParams: {} });
    this.aplicarFiltro();
  }

  abrirDialog(idAluno?: number): void {
    const ref = this.dialog.open(ObservacaoDialogComponent, {
      width: '560px',
      data: { idInstituicao: this.idInstituicao, idUsuario: this.idUsuario, idAluno }
    });
    ref.afterClosed().subscribe(criado => {
      if (criado) this.carregar();
    });
  }

  editarObservacao(obs: ObservacaoResponse): void {
    const ref = this.dialog.open(ObservacaoDialogComponent, {
      width: '560px',
      data: { idInstituicao: this.idInstituicao, idUsuario: this.idUsuario, observacaoParaEditar: obs }
    });
    ref.afterClosed().subscribe(ok => {
      if (ok) this.carregar();
    });
  }

  excluirObservacao(obs: ObservacaoResponse): void {
    if (!confirm('Excluir esta observação? Essa ação não pode ser desfeita.')) return;
    this.obsService.excluir(obs.id).subscribe({
      next: () => {
        this.snack.open('Observação excluída.', '', { duration: 3000 });
        this.carregar();
      },
      error: () => this.snack.open('Erro ao excluir.', 'Fechar', { duration: 4000 })
    });
  }

  labelCategoria(cat: string): string {
    const m: Record<string, string> = {
      COMPORTAMENTO: 'Comportamento',
      APRENDIZAGEM: 'Aprendizagem',
      SAUDE: 'Saúde'
    };
    return m[cat] ?? cat;
  }

  corCategoria(cat: string): string {
    const m: Record<string, string> = {
      COMPORTAMENTO: 'cat-comp',
      APRENDIZAGEM: 'cat-apren',
      SAUDE: 'cat-saude'
    };
    return m[cat] ?? '';
  }

  formatarData(iso: string): string {
    return new Date(iso).toLocaleDateString('pt-BR');
  }
}
