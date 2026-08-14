import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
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

  categorias = [
    { valor: '', label: 'Todas' },
    { valor: 'COMPORTAMENTO', label: 'Comportamento' },
    { valor: 'APRENDIZAGEM', label: 'Aprendizagem' },
    { valor: 'SAUDE', label: 'Saúde' },
  ];

  private idInstituicao!: number;
  private idUsuario!: number;

  constructor(
    private obsService: ObservacaoService,
    private authService: AuthService,
    private route: ActivatedRoute,
    private dialog: MatDialog,
    private snack: MatSnackBar
  ) {}

  ngOnInit(): void {
    const usuario = this.authService.getUsuarioLogado();
    if (usuario) {
      this.idInstituicao = usuario.idInstituicao;
      this.idUsuario = usuario.idUsuario;
    }
    this.carregar();

    const params = this.route.snapshot.queryParamMap;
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
    this.filtradas = this.observacoes.filter(o =>
      o.descricao.toLowerCase().includes(termo) ||
      o.sujeitos.some(s => s.nomeAluno?.toLowerCase().includes(termo))
    );
  }

  onBusca(valor: string): void {
    this.busca = valor;
    this.aplicarFiltro();
  }

  onCategoria(valor: string): void {
    this.categoriaFiltro = valor;
    this.carregar();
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
