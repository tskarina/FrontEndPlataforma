import { Component, Input, OnInit } from '@angular/core';
import { forkJoin } from 'rxjs';
import { TurmaService } from '../../../core/services/turma.service';
import { AlunoService } from '../../../core/services/aluno.service';
import { EquipeService, MembroEquipe } from '../../../core/services/equipe.service';

interface Passo {
  titulo: string;
  descricao: string;
  icone: string;
  feito: boolean;
  rota: string;
  queryParams?: Record<string, string>;
  acao: string;
}

/**
 * Lista de "Primeiros passos" para a escola que está começando: aparece no painel da
 * direção e da secretaria até tudo estar feito (ou até a pessoa dispensar).
 * Cada passo leva direto ao formulário certo.
 */
@Component({
  selector: 'app-primeiros-passos',
  standalone: false,
  templateUrl: './primeiros-passos.component.html',
  styleUrl: './primeiros-passos.component.scss'
})
export class PrimeirosPassosComponent implements OnInit {

  @Input({ required: true }) idInstituicao!: number;
  @Input({ required: true }) role!: string;

  passos: Passo[] = [];
  visivel = false;

  constructor(
    private turmaService: TurmaService,
    private alunoService: AlunoService,
    private equipeService: EquipeService,
  ) {}

  ngOnInit(): void {
    if (localStorage.getItem(this.chaveDispensa) === '1') return;

    forkJoin({
      turmas: this.turmaService.listar(this.idInstituicao),
      alunos: this.alunoService.listar(this.idInstituicao),
      equipe: this.equipeService.listar(),
    }).subscribe({
      next: ({ turmas, alunos, equipe }) => {
        this.passos = this.montarPassos(turmas.length > 0, alunos.length > 0, equipe);
        this.visivel = this.feitos < this.passos.length;
      },
      error: () => this.visivel = false
    });
  }

  get feitos(): number {
    return this.passos.filter(p => p.feito).length;
  }

  get progresso(): number {
    return this.passos.length ? Math.round(this.feitos / this.passos.length * 100) : 0;
  }

  /** O primeiro passo ainda não feito ganha destaque. */
  get proximo(): Passo | undefined {
    return this.passos.find(p => !p.feito);
  }

  dispensar(): void {
    localStorage.setItem(this.chaveDispensa, '1');
    this.visivel = false;
  }

  private get chaveDispensa(): string {
    return `primeiros_passos.dispensado.${this.idInstituicao}.${this.role}`;
  }

  private montarPassos(temTurmas: boolean, temAlunos: boolean, equipe: MembroEquipe[]): Passo[] {
    const tem = (cargos: string[]) => equipe.some(m => cargos.includes(m.cargoEscolar));
    const professores = ['PROFESSOR_SALA', 'PROFESSOR_ESPECIALISTA', 'PROFESSOR_AUXILIAR'];

    const turmas: Passo = {
      titulo: 'Criar as turmas', icone: 'class', feito: temTurmas,
      descricao: 'Nome, série e turno de cada turma da escola.',
      rota: '/turmas', queryParams: { novo: 'true' }, acao: 'Criar turma',
    };

    if (this.role === 'SECRETARIA') {
      return [
        turmas,
        {
          titulo: 'Cadastrar os alunos', icone: 'person_add', feito: temAlunos,
          descricao: 'Um por um ou importando uma planilha. Cada aluno entra em uma turma.',
          rota: '/alunos', queryParams: { novo: 'true' }, acao: 'Cadastrar aluno',
        },
        {
          titulo: 'Convidar os professores', icone: 'mail', feito: tem(professores),
          descricao: 'Cada professor recebe um link e cria a própria senha.',
          rota: '/equipe', queryParams: { convidar: 'true' }, acao: 'Convidar',
        },
      ];
    }

    // Direção
    return [
      {
        titulo: 'Convidar a secretaria', icone: 'badge', feito: tem(['SECRETARIA']),
        descricao: 'É a secretaria que cadastra os alunos e convida os professores.',
        rota: '/equipe', queryParams: { convidar: 'SECRETARIA' }, acao: 'Convidar',
      },
      turmas,
      {
        titulo: 'Convidar a coordenação', icone: 'supervisor_account', feito: tem(['COORDENADOR', 'ORIENTADOR']),
        descricao: 'Coordenação e orientação acompanham as observações e intervenções.',
        rota: '/equipe', queryParams: { convidar: 'COORDENADOR' }, acao: 'Convidar',
      },
      {
        titulo: 'Alunos cadastrados', icone: 'groups', feito: temAlunos,
        descricao: 'Feito pela secretaria. Aqui fica marcado quando os primeiros alunos entrarem.',
        rota: '/alunos', acao: 'Ver alunos',
      },
    ];
  }
}
