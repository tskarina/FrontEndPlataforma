import { formatarDataBr } from '../../../shared/utils/datas';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ObservacaoService } from '../../../core/services/observacao.service';
import { ComentarioService } from '../../../core/services/comentario.service';
import { AuthService } from '../../../core/services/auth.service';
import { ObservacaoResponse } from '../../../core/models/observacao.model';
import { TurmaService } from '../../../core/services/turma.service';
import { ComentarioResponse } from '../../../core/models/comentario.model';
import { ObservacaoDialogComponent } from '../observacao-dialog/observacao-dialog.component';
import { ConfirmDialogComponent } from '../../../shared/confirm-dialog/confirm-dialog.component';

/** Um card da visão "Por aluno": todas as observações de um aluno (ou da turma toda). */
export interface GrupoObservacoes {
  chave: string;
  titulo: string;
  subtitulo: string;
  tipo: 'aluno' | 'turma';
  idAluno?: number;
  idTurma: number;
  observacoes: ObservacaoResponse[];   // mais recente primeiro
  porCategoria: { categoria: string; total: number }[];
}

type ModoVisao = 'aluno' | 'recentes';
const CHAVE_MODO = 'observacoes.modo';

@Component({
  selector: 'app-observacao-list',
  standalone: false,
  templateUrl: './observacao-list.component.html',
  styleUrl: './observacao-list.component.scss'
})
export class ObservacaoListComponent implements OnInit {
  observacoes: ObservacaoResponse[] = [];
  filtradas: ObservacaoResponse[] = [];
  grupos: GrupoObservacoes[] = [];
  gruposAbertos: Record<string, boolean> = {};
  modo: ModoVisao = (localStorage.getItem(CHAVE_MODO) as ModoVisao) ?? 'aluno';
  private nomesTurmas = new Map<number, string>();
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
    private turmaService: TurmaService,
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
    // link do painel para registros de colegas: não esconder atrás de "só as minhas"
    if (params.get('todas') === 'true') { this.filtroMinhas = false; }
    if (params.get('filtroAluno')) {
      this.filtroAlunoId = Number(params.get('filtroAluno'));
      this.filtroAlunoNome = params.get('nomeAluno');
    }

    this.carregar();
    this.turmaService.listar(this.idInstituicao).subscribe({
      next: turmas => {
        turmas.forEach(t => this.nomesTurmas.set(t.id, t.nomeTurma));
        this.agrupar();
      },
      error: () => {}
    });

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
    this.agrupar();
  }

  // ── Visão "Por aluno" ────────────────────────────────

  /** Vindo da ficha de um aluno, a lista já é só dele: mostra os registros direto. */
  get mostrarGrupos(): boolean {
    return this.modo === 'aluno' && this.filtroAlunoId === null;
  }

  mudarModo(modo: ModoVisao): void {
    this.modo = modo;
    localStorage.setItem(CHAVE_MODO, modo);
  }

  private agrupar(): void {
    const mapa = new Map<string, GrupoObservacoes>();
    const novoGrupo = (chave: string, base: Omit<GrupoObservacoes, 'chave' | 'observacoes' | 'porCategoria'>) => {
      let g = mapa.get(chave);
      if (!g) { g = { chave, ...base, observacoes: [], porCategoria: [] }; mapa.set(chave, g); }
      return g;
    };

    for (const obs of this.filtradas) {
      const nomeTurma = this.nomesTurmas.get(obs.idTurma) ?? '';
      if (obs.escopo === 'TURMA' || obs.sujeitos.length === 0) {
        novoGrupo(`turma-${obs.idTurma}`, {
          titulo: 'Turma toda', subtitulo: nomeTurma, tipo: 'turma', idTurma: obs.idTurma,
        }).observacoes.push(obs);
        continue;
      }
      // Uma observação com dois alunos aparece no card de cada um.
      for (const s of obs.sujeitos) {
        novoGrupo(`aluno-${s.idAluno}`, {
          titulo: s.nomeAluno ?? 'Aluno', subtitulo: nomeTurma, tipo: 'aluno',
          idAluno: s.idAluno, idTurma: obs.idTurma,
        }).observacoes.push(obs);
      }
    }

    const grupos = [...mapa.values()];
    for (const g of grupos) {
      g.observacoes.sort((a, b) => b.dataObservacao.localeCompare(a.dataObservacao) || b.id - a.id);
      // A turma atual do aluno é a da observação mais recente.
      g.idTurma = g.observacoes[0].idTurma;
      g.subtitulo = this.nomesTurmas.get(g.idTurma) ?? g.subtitulo;
      const contagem = new Map<string, number>();
      g.observacoes.forEach(o => contagem.set(o.categoria, (contagem.get(o.categoria) ?? 0) + 1));
      g.porCategoria = [...contagem.entries()]
        .map(([categoria, total]) => ({ categoria, total }))
        .sort((a, b) => b.total - a.total);
    }
    // Quem teve registro mais recente aparece primeiro.
    this.grupos = grupos.sort((a, b) =>
      b.observacoes[0].dataObservacao.localeCompare(a.observacoes[0].dataObservacao)
      || a.titulo.localeCompare(b.titulo));
  }

  toggleGrupo(g: GrupoObservacoes): void {
    this.gruposAbertos[g.chave] = !this.gruposAbertos[g.chave];
  }

  novaParaGrupo(g: GrupoObservacoes): void {
    if (g.tipo === 'aluno') {
      this.abrirDialog(g.idAluno, g.idTurma, 'INDIVIDUAL');
    } else {
      this.abrirDialog(undefined, g.idTurma, 'TURMA');
    }
  }

  resumo(texto: string, limite = 90): string {
    return texto.length > limite ? texto.slice(0, limite).trimEnd() + '…' : texto;
  }

  get totalRegistrosTexto(): string {
    const n = this.filtradas.length;
    const registros = `${n} registro${n !== 1 ? 's' : ''}`;
    if (!this.mostrarGrupos) return registros;
    const alunos = this.grupos.filter(g => g.tipo === 'aluno').length;
    return `${registros} · ${alunos} aluno${alunos !== 1 ? 's' : ''}`;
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
