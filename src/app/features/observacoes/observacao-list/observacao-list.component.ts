import { formatarDataBr } from '../../../shared/utils/datas';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ObservacaoService } from '../../../core/services/observacao.service';
import { ComentarioService } from '../../../core/services/comentario.service';
import { AuthService } from '../../../core/services/auth.service';
import { ObservacaoResponse } from '../../../core/models/observacao.model';
import { ComentarioResponse } from '../../../core/models/comentario.model';
import { ObservacaoDialogComponent } from '../observacao-dialog/observacao-dialog.component';
import { ConfirmDialogComponent } from '../../../shared/confirm-dialog/confirm-dialog.component';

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

  comentariosMap: Record<number, ComentarioResponse[]> = {};
  comentariosAbertos: Record<number, boolean> = {};
  comentariosCarregando: Record<number, boolean> = {};
  enviandoComentario: Record<number, boolean> = {};
  novoComentario: Record<number, string> = {};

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
    private comentarioService: ComentarioService,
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
      if (usuario.role === 'PROFESSOR') { this.filtroMinhas = true; }
    }

    const params = this.route.snapshot.queryParamMap;
    if (params.get('filtroAluno')) {
      this.filtroAlunoId = Number(params.get('filtroAluno'));
      this.filtroAlunoNome = params.get('nomeAluno');
    }

    this.carregar();

    if (params.get('novaObservacao') === 'true') {
      const idAluno = params.get('idAluno') ? Number(params.get('idAluno')) : undefined;
      const idTurma = params.get('idTurma') ? Number(params.get('idTurma')) : undefined;
      const escopo = params.get('escopo') ?? undefined;
      setTimeout(() => this.abrirDialog(idAluno, idTurma, escopo), 300);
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

  abrirDialog(idAluno?: number, idTurma?: number, escopo?: string): void {
    const ref = this.dialog.open(ObservacaoDialogComponent, {
      width: '560px',
      data: { idInstituicao: this.idInstituicao, idUsuario: this.idUsuario, idAluno, idTurma, escopo }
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
    const ref = this.dialog.open(ConfirmDialogComponent, {
      width: '360px',
      data: {
        titulo: 'Excluir observação',
        mensagem: 'Essa ação não pode ser desfeita. Deseja continuar?',
        labelConfirmar: 'Excluir'
      }
    });
    ref.afterClosed().subscribe(confirmado => {
      if (!confirmado) return;
      this.obsService.excluir(obs.id).subscribe({
        next: () => {
          this.snack.open('Observação excluída.', '', { duration: 3000 });
          this.carregar();
        },
        error: () => this.snack.open('Erro ao excluir.', 'Fechar', { duration: 4000 })
      });
    });
  }

  // ── Comentários ──────────────────────────────────────

  toggleComentarios(obs: ObservacaoResponse): void {
    this.comentariosAbertos[obs.id] = !this.comentariosAbertos[obs.id];
    if (this.comentariosAbertos[obs.id] && !this.comentariosMap[obs.id]) {
      this.carregarComentarios(obs.id);
    }
  }

  carregarComentarios(idObservacao: number): void {
    this.comentariosCarregando[idObservacao] = true;
    this.comentarioService.listarPorObservacao(idObservacao).subscribe({
      next: lista => {
        this.comentariosMap[idObservacao] = lista;
        this.comentariosCarregando[idObservacao] = false;
      },
      error: () => { this.comentariosCarregando[idObservacao] = false; }
    });
  }

  adicionarComentario(obs: ObservacaoResponse, input: HTMLTextAreaElement): void {
    const texto = input.value.trim();
    if (!texto) return;
    this.enviandoComentario[obs.id] = true;
    this.comentarioService.criar({
      idInstituicao: this.idInstituicao,
      idUsuario: this.idUsuario,
      idObservacao: obs.id,
      texto
    }).subscribe({
      next: novo => {
        this.comentariosMap[obs.id] = [...(this.comentariosMap[obs.id] ?? []), novo];
        input.value = '';
        this.enviandoComentario[obs.id] = false;
      },
      error: () => {
        this.snack.open('Erro ao adicionar comentário.', 'Fechar', { duration: 4000 });
        this.enviandoComentario[obs.id] = false;
      }
    });
  }

  contarComentarios(id: number): number {
    return this.comentariosMap[id]?.length ?? 0;
  }

  formatarDataHora(iso: string): string {
    return new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  // ─────────────────────────────────────────────────────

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
    return formatarDataBr(iso);
  }
}
