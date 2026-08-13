import { Component, OnInit } from '@angular/core';
import { forkJoin } from 'rxjs';
import { TurmaService } from '../../../core/services/turma.service';
import { AlunoService } from '../../../core/services/aluno.service';
import { AuthService } from '../../../core/services/auth.service';
import { TurmaResponse } from '../../../core/models/turma.model';

interface TurmaCard extends TurmaResponse {
  totalAtivos: number;
  totalTransferidos: number;
  totalInativos: number;
}

@Component({
  selector: 'app-turma-list',
  standalone: false,
  templateUrl: './turma-list.component.html',
  styleUrl: './turma-list.component.scss'
})
export class TurmaListComponent implements OnInit {

  turmas: TurmaCard[] = [];
  carregando = true;

  private readonly turnoLabel: Record<string, string> = {
    MATUTINO:   'Matutino',
    VESPERTINO: 'Vespertino',
    NOTURNO:    'Noturno',
    INTEGRAL:   'Integral',
  };

  constructor(
    private turmaService: TurmaService,
    private alunoService: AlunoService,
    private authService: AuthService,
  ) {}

  ngOnInit(): void {
    const usuario = this.authService.getUsuarioLogado();
    if (!usuario) return;

    forkJoin({
      turmas: this.turmaService.listar(usuario.idInstituicao),
      alunos: this.alunoService.listar(usuario.idInstituicao),
    }).subscribe({
      next: ({ turmas, alunos }) => {
        this.turmas = turmas.map(t => ({
          ...t,
          totalAtivos:       alunos.filter(a => a.idTurma === t.id && a.statusAluno === 'ATIVO').length,
          totalTransferidos: alunos.filter(a => a.idTurma === t.id && a.statusAluno === 'TRANSFERIDO').length,
          totalInativos:     alunos.filter(a => a.idTurma === t.id && a.statusAluno === 'INATIVO').length,
        }));
        this.carregando = false;
      },
      error: () => { this.carregando = false; }
    });
  }

  labelTurno(turno: string): string {
    return this.turnoLabel[turno] ?? turno;
  }

  iniciais(nome: string): string {
    return nome.trim().substring(0, 2).toUpperCase();
  }
}
