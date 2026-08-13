import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { AlunoService } from '../../core/services/aluno.service';
import { AlunoResponse } from '../../core/models/aluno.model';

export interface BuscaGlobalData {
  idInstituicao: number;
}

@Component({
  selector: 'app-busca-global',
  standalone: false,
  templateUrl: './busca-global.component.html',
  styleUrl: './busca-global.component.scss',
})
export class BuscaGlobalComponent implements OnInit {
  termo = '';
  alunos: AlunoResponse[] = [];
  filtrados: AlunoResponse[] = [];
  carregando = true;

  constructor(
    @Inject(MAT_DIALOG_DATA) private data: BuscaGlobalData,
    private dialogRef: MatDialogRef<BuscaGlobalComponent>,
    private alunoService: AlunoService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.alunoService.listar(this.data.idInstituicao).subscribe({
      next: (list) => { this.alunos = list; this.carregando = false; },
      error: () => { this.carregando = false; }
    });
  }

  buscar(valor: string): void {
    this.termo = valor;
    if (!valor.trim()) { this.filtrados = []; return; }
    const t = valor.toLowerCase();
    this.filtrados = this.alunos
      .filter(a => a.nomeAluno.toLowerCase().includes(t) || a.matriculaAluno.toLowerCase().includes(t))
      .slice(0, 8);
  }

  selecionar(aluno: AlunoResponse): void {
    this.dialogRef.close();
    this.router.navigate(['/alunos'], { queryParams: { busca: aluno.nomeAluno } });
  }

  fechar(): void {
    this.dialogRef.close();
  }

  statusLabel(status: string): string {
    if (status === 'ATIVO') return 'Ativo';
    if (status === 'TRANSFERIDO') return 'Transferido';
    return 'Inativo';
  }
}
