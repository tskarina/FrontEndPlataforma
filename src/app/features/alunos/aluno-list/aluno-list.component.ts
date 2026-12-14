import { hojeIso } from '../../../shared/utils/datas';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AlunoService } from '../../../core/services/aluno.service';
import { TurmaService } from '../../../core/services/turma.service';
import { AuthService } from '../../../core/services/auth.service';
import { AlunoResponse } from '../../../core/models/aluno.model';
import { TurmaResponse } from '../../../core/models/turma.model';
import { AlunoDialogComponent } from '../aluno-dialog/aluno-dialog.component';
import { AlunoDetalheComponent } from '../aluno-detalhe/aluno-detalhe.component';
import { AlunoImportarDialogComponent } from '../aluno-importar-dialog/aluno-importar-dialog.component';

@Component({
  selector: 'app-aluno-list',
  standalone: false,
  templateUrl: './aluno-list.component.html',
  styleUrl: './aluno-list.component.scss'
})
export class AlunoListComponent implements OnInit {
  alunos: AlunoResponse[] = [];
  filtrados: AlunoResponse[] = [];
  turmas: TurmaResponse[] = [];
  carregando = true;
  busca = '';
  filtroStatus: 'TODOS' | 'ATIVO' | 'TRANSFERIDO' | 'INATIVO' | 'SEMTURMA' = 'TODOS';
  filtroTurma: number | null = null;
  /** Vindo do painel: abre a ficha deste aluno assim que a lista carregar. */
  private abrirAlunoId: number | null = null;
  private turmasCarregadas = false;
  ordenacao: 'NOME_ASC' | 'NOME_DESC' | 'DATA_DESC' | 'DATA_ASC' = 'NOME_ASC';

  private idInstituicao!: number;
  role = '';

  constructor(
    private alunoService: AlunoService,
    private turmaService: TurmaService,
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router,
    private dialog: MatDialog,
    private bottomSheet: MatBottomSheet,
    private snack: MatSnackBar
  ) {}

  ngOnInit(): void {
    const usuario = this.authService.getUsuarioLogado();
    if (usuario) {
      this.idInstituicao = usuario.idInstituicao;
      this.role = usuario.role;
    }
    this.turmaService.listar(this.idInstituicao).subscribe({
      next: (t) => {
        this.turmas = t;
        this.turmasCarregadas = true;
        this.abrirAlunoPendente();
      }
    });

    // Filtros vindos dos cards do painel (ex.: /alunos?status=TRANSFERIDO, ?turma=3, ?aluno=7)
    const params = this.route.snapshot.queryParamMap;
    const buscaParam = params.get('busca');
    if (buscaParam) this.busca = buscaParam;
    const statusParam = params.get('status');
    if (statusParam && ['TODOS', 'ATIVO', 'TRANSFERIDO', 'INATIVO', 'SEMTURMA'].includes(statusParam)) {
      this.filtroStatus = statusParam as any;
    }
    const turmaParam = Number(params.get('turma'));
    if (turmaParam) this.filtroTurma = turmaParam;
    const alunoParam = Number(params.get('aluno'));
    if (alunoParam) this.abrirAlunoId = alunoParam;
    if (params.get('novo') === 'true') {
      this.router.navigate([], { queryParams: {}, replaceUrl: true });
      setTimeout(() => this.abrirDialog(), 300);
    }

    this.carregar();
  }

  carregar(): void {
    this.carregando = true;
    this.alunoService.listar(this.idInstituicao).subscribe({
      next: (data) => {
        this.alunos = data;
        this.aplicarFiltro();
        this.carregando = false;
        this.abrirAlunoPendente();
      },
      error: () => {
        this.snack.open('Erro ao carregar alunos.', 'Fechar', { duration: 4000 });
        this.carregando = false;
      }
    });
  }

  aplicarFiltro(): void {
    const termo = this.busca.toLowerCase();
    let lista = this.alunos.filter(a => {
      const baterTexto = !termo || a.nomeAluno.toLowerCase().includes(termo) || a.matriculaAluno.toLowerCase().includes(termo);
      const baterStatus =
        this.filtroStatus === 'TODOS' ? true :
        this.filtroStatus === 'SEMTURMA' ? !a.idTurma :
        a.statusAluno === this.filtroStatus;
      const baterTurma = this.filtroTurma == null || a.idTurma === this.filtroTurma;
      return baterTexto && baterStatus && baterTurma;
    });

    lista = lista.sort((a, b) => {
      switch (this.ordenacao) {
        case 'NOME_ASC':   return a.nomeAluno.localeCompare(b.nomeAluno);
        case 'NOME_DESC':  return b.nomeAluno.localeCompare(a.nomeAluno);
        case 'DATA_DESC':  return new Date(b.criadoEm).getTime() - new Date(a.criadoEm).getTime();
        case 'DATA_ASC':   return new Date(a.criadoEm).getTime() - new Date(b.criadoEm).getTime();
      }
    });

    this.filtrados = lista;
  }

  onBusca(valor: string): void {
    this.busca = valor;
    this.aplicarFiltro();
  }

  onFiltroStatus(valor: string): void {
    this.filtroStatus = (valor as any) || 'TODOS';
    this.aplicarFiltro();
  }

  onOrdenacao(valor: string): void {
    this.ordenacao = valor as any;
    this.aplicarFiltro();
  }

  onFiltroTurma(idTurma: number | null): void {
    this.filtroTurma = idTurma;
    this.aplicarFiltro();
  }

  abrirImportar(): void {
    const ref = this.dialog.open(AlunoImportarDialogComponent, {
      width: '600px',
      data: { idInstituicao: this.idInstituicao, turmas: this.turmas }
    });
    ref.afterClosed().subscribe(ok => {
      if (ok) this.carregar();
    });
  }

  get semTurmaCount(): number {
    return this.alunos.filter(a => !a.idTurma).length;
  }

  podeAdicionar(): boolean {
    return this.role === 'SECRETARIA';
  }

  desativar(aluno: AlunoResponse): void {
    if (!confirm(`Desativar "${aluno.nomeAluno}"?`)) return;
    this.alunoService.desativar(aluno.id).subscribe({
      next: () => {
        this.snack.open('Aluno desativado.', '', { duration: 3000 });
        this.carregar();
      },
      error: () => this.snack.open('Erro ao desativar aluno.', 'Fechar', { duration: 4000 })
    });
  }

  transferir(aluno: AlunoResponse): void {
    if (!confirm(`Marcar "${aluno.nomeAluno}" como transferido?`)) return;
    this.alunoService.transferir(aluno.id).subscribe({
      next: () => {
        this.snack.open('Aluno transferido.', '', { duration: 3000 });
        this.carregar();
      },
      error: () => this.snack.open('Erro ao transferir aluno.', 'Fechar', { duration: 4000 })
    });
  }

  private abrirAlunoPendente(): void {
    if (this.abrirAlunoId === null || this.carregando || !this.turmasCarregadas) return;
    const aluno = this.alunos.find(a => a.id === this.abrirAlunoId);
    this.abrirAlunoId = null;
    if (aluno) this.verDetalhe(aluno);
  }

  verDetalhe(aluno: AlunoResponse, event?: Event): void {
    const target = event?.target as HTMLElement | undefined;
    if (target?.closest('button')) return;
    const sheet = this.bottomSheet.open(AlunoDetalheComponent, {
      data: {
        aluno,
        turmas: this.turmas,
        isSecretaria: this.podeAdicionar(),
        idInstituicao: this.idInstituicao,
      },
      panelClass: 'detalhe-panel',
    });
    sheet.afterDismissed().subscribe(result => {
      if (result?.atualizado) this.carregar();
    });
  }

  exportarCSV(): void {
    const linhas = [
      ['Nome', 'Matrícula', 'Status', 'Data Nascimento', 'Cadastrado em'],
      ...this.filtrados.map(a => [
        a.nomeAluno,
        a.matriculaAluno,
        a.statusAluno,
        a.dataNascimentoAluno ?? '',
        a.criadoEm,
      ])
    ];
    const csv = linhas.map(l => l.join(';')).join('\r\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `alunos_${hojeIso()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  abrirDialog(): void {
    const ref = this.dialog.open(AlunoDialogComponent, {
      width: '480px',
      data: { idInstituicao: this.idInstituicao }
    });
    ref.afterClosed().subscribe(criado => {
      if (criado) this.carregar();
    });
  }

  calcularIdade(dataNascimento?: string): string {
    if (!dataNascimento) return '—';
    const anos = Math.floor(
      (Date.now() - new Date(dataNascimento).getTime()) / (365.25 * 24 * 60 * 60 * 1000)
    );
    return `${anos} anos`;
  }
}
