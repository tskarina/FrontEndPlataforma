import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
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
  filtroStatus: 'TODOS' | 'ATIVO' | 'TRANSFERIDO' | 'INATIVO' = 'TODOS';

  private idInstituicao!: number;
  role = '';

  constructor(
    private alunoService: AlunoService,
    private turmaService: TurmaService,
    private authService: AuthService,
    private route: ActivatedRoute,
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
      next: (t) => { this.turmas = t; }
    });
    const buscaParam = this.route.snapshot.queryParamMap.get('busca');
    if (buscaParam) this.busca = buscaParam;
    this.carregar();
  }

  carregar(): void {
    this.carregando = true;
    this.alunoService.listar(this.idInstituicao).subscribe({
      next: (data) => {
        this.alunos = data;
        this.aplicarFiltro();
        this.carregando = false;
      },
      error: () => {
        this.snack.open('Erro ao carregar alunos.', 'Fechar', { duration: 4000 });
        this.carregando = false;
      }
    });
  }

  aplicarFiltro(): void {
    const termo = this.busca.toLowerCase();
    this.filtrados = this.alunos.filter(a => {
      const baterTexto = a.nomeAluno.toLowerCase().includes(termo) || a.matriculaAluno.toLowerCase().includes(termo);
      const baterStatus = this.filtroStatus === 'TODOS' || a.statusAluno === this.filtroStatus;
      return baterTexto && baterStatus;
    });
  }

  onBusca(valor: string): void {
    this.busca = valor;
    this.aplicarFiltro();
  }

  onFiltroStatus(valor: string): void {
    this.filtroStatus = (valor as any) || 'TODOS';
    this.aplicarFiltro();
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

  verDetalhe(aluno: AlunoResponse, event: Event): void {
    const target = event.target as HTMLElement;
    if (target.closest('button')) return;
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
    link.download = `alunos_${new Date().toISOString().slice(0, 10)}.csv`;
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
