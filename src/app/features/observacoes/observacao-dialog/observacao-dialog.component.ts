import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ObservacaoService } from '../../../core/services/observacao.service';
import { AlunoService } from '../../../core/services/aluno.service';
import { TurmaService } from '../../../core/services/turma.service';
import { AlunoResponse } from '../../../core/models/aluno.model';
import { TurmaResponse } from '../../../core/models/turma.model';
import { ObservacaoResponse } from '../../../core/models/observacao.model';

export interface ObservacaoDialogData {
  idInstituicao: number;
  idUsuario: number;
  idAluno?: number;
  idTurma?: number;
  escopo?: string;
  observacaoParaEditar?: ObservacaoResponse;
}

@Component({
  selector: 'app-observacao-dialog',
  standalone: false,
  templateUrl: './observacao-dialog.component.html',
})
export class ObservacaoDialogComponent implements OnInit {
  form: FormGroup;
  salvando = false;
  alunos: AlunoResponse[] = [];
  turmas: TurmaResponse[] = [];

  readonly hoje = new Date().toLocaleDateString('en-CA');
  get modoEdicao(): boolean { return !!this.data.observacaoParaEditar; }

  categorias = ['COMPORTAMENTO', 'APRENDIZAGEM', 'SAUDE'];
  escopos = ['INDIVIDUAL', 'TURMA'];
  papeis = ['PROTAGONISTA', 'ENVOLVIDO'];

  niveis = [
    { valor: 'POSITIVA', label: 'Positiva' },
    { valor: 'ATENCAO', label: 'Atenção' },
    { valor: 'PREOCUPANTE', label: 'Preocupante' },
    { valor: 'URGENTE', label: 'Urgente' },
  ];

  labelCategoria: Record<string, string> = {
    COMPORTAMENTO: 'Comportamento',
    APRENDIZAGEM: 'Aprendizagem',
    SAUDE: 'Saúde'
  };

  constructor(
    private fb: FormBuilder,
    private obsService: ObservacaoService,
    private alunoService: AlunoService,
    private turmaService: TurmaService,
    private snack: MatSnackBar,
    private dialogRef: MatDialogRef<ObservacaoDialogComponent>,
    @Inject(MAT_DIALOG_DATA) private data: ObservacaoDialogData
  ) {
    const obs = data.observacaoParaEditar;
    const escopoInicial = data.escopo ?? obs?.escopo ?? 'INDIVIDUAL';
    this.form = this.fb.group({
      categoria: [obs?.categoria ?? '', Validators.required],
      escopo: [escopoInicial, Validators.required],
      idTurma: [obs?.idTurma ?? null, Validators.required],
      dataObservacao: [obs?.dataObservacao ?? this.hoje, Validators.required],
      descricao: [obs?.descricao ?? '', [Validators.required, Validators.minLength(10)]],
      idAluno: [obs?.sujeitos?.[0]?.idAluno ?? null, Validators.required],
      papel: [obs?.sujeitos?.[0]?.papel ?? 'PROTAGONISTA'],
      nivel: [obs?.nivel ?? null]
    });
    if (obs) {
      this.form.get('escopo')?.disable();
      this.form.get('idTurma')?.disable();
      this.form.get('dataObservacao')?.disable();
    }
    this.form.get('escopo')?.valueChanges.subscribe(v => this.atualizarValidacaoAluno(v));
    this.atualizarValidacaoAluno(escopoInicial);
    this.form.get('categoria')?.valueChanges.subscribe(() => this.atualizarValidacaoNivel());
    this.form.get('escopo')?.valueChanges.subscribe(() => this.atualizarValidacaoNivel());
    this.atualizarValidacaoNivel();
    this.form.get('idTurma')?.valueChanges.subscribe(id => {
      if (id) { this.carregarAlunosDaTurma(id); }
      this.form.get('idAluno')?.setValue(null);
    });
  }

  private carregarAlunosDaTurma(idTurma: number): void {
    this.alunoService.listarPorTurma(idTurma).subscribe({
      next: (data) => { this.alunos = data.filter(a => a.statusAluno === 'ATIVO'); },
      error: () => {}
    });
  }

  private atualizarValidacaoAluno(escopo: string): void {
    const ctrl = this.form.get('idAluno');
    if (escopo === 'INDIVIDUAL') {
      ctrl?.setValidators(Validators.required);
    } else {
      ctrl?.clearValidators();
    }
    ctrl?.updateValueAndValidity();
  }

  /** O nível só vale para comportamento de um aluno; em observação antiga continua opcional. */
  get pedeNivel(): boolean {
    const v = this.form.getRawValue();
    return v.categoria === 'COMPORTAMENTO' && v.escopo === 'INDIVIDUAL';
  }

  private atualizarValidacaoNivel(): void {
    const ctrl = this.form.get('nivel');
    ctrl?.setValidators(this.pedeNivel && !this.modoEdicao ? Validators.required : null);
    ctrl?.updateValueAndValidity();
  }

  ngOnInit(): void {
    this.alunoService.listar(this.data.idInstituicao).subscribe({
      next: (data) => {
        this.alunos = data.filter(a => a.statusAluno === 'ATIVO');
        if (this.modoEdicao) return;
        // A turma vem primeiro: trocar a turma limpa o aluno escolhido.
        const idTurma = this.data.idTurma
          ?? this.alunos.find(a => a.id === this.data.idAluno)?.idTurma;
        if (idTurma) {
          this.form.get('idTurma')?.setValue(idTurma);
        }
        if (this.data.idAluno) {
          this.form.get('idAluno')?.setValue(this.data.idAluno);
        }
      },
      error: () => {}
    });
    this.turmaService.listar(this.data.idInstituicao).subscribe({
      next: (data) => { this.turmas = data; },
      error: () => {}
    });
  }

  get escopoIndividual(): boolean {
    return this.form.getRawValue().escopo === 'INDIVIDUAL';
  }

  salvar(): void {
    if (this.form.invalid) return;
    this.salvando = true;
    const v = this.form.getRawValue();

    if (this.modoEdicao) {
      this.obsService.atualizar(this.data.observacaoParaEditar!.id, {
        categoria: v.categoria,
        descricao: v.descricao,
        nivel: this.pedeNivel ? v.nivel : null,
      }).subscribe({
        next: () => {
          this.snack.open('Observação atualizada!', '', { duration: 3000 });
          this.dialogRef.close(true);
        },
        error: () => {
          this.snack.open('Erro ao atualizar.', 'Fechar', { duration: 4000 });
          this.salvando = false;
        }
      });
      return;
    }

    const sujeitos = this.escopoIndividual && v.idAluno
      ? [{ idAluno: v.idAluno, papel: v.papel }]
      : [];

    this.obsService.criar({
      idInstituicao: this.data.idInstituicao,
      idUsuario: this.data.idUsuario,
      idTurma: v.idTurma,
      categoria: v.categoria,
      nivel: this.pedeNivel ? v.nivel : null,
      escopo: v.escopo,
      dataObservacao: v.dataObservacao,
      descricao: v.descricao,
      sujeitos
    }).subscribe({
      next: () => {
        this.snack.open('Observação registrada!', '', { duration: 3000 });
        this.dialogRef.close(true);
      },
      error: () => {
        this.snack.open('Erro ao salvar observação.', 'Fechar', { duration: 4000 });
        this.salvando = false;
      }
    });
  }
}
