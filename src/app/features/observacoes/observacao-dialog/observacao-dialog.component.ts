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

  get modoEdicao(): boolean { return !!this.data.observacaoParaEditar; }

  categorias = ['COMPORTAMENTO', 'APRENDIZAGEM', 'SAUDE'];
  escopos = ['INDIVIDUAL', 'TURMA'];
  papeis = ['PROTAGONISTA', 'ENVOLVIDO'];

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
    this.form = this.fb.group({
      categoria: [obs?.categoria ?? '', Validators.required],
      escopo: [obs?.escopo ?? 'INDIVIDUAL', Validators.required],
      idTurma: [obs?.idTurma ?? null, Validators.required],
      dataObservacao: [obs?.dataObservacao ?? '', Validators.required],
      descricao: [obs?.descricao ?? '', [Validators.required, Validators.minLength(10)]],
      idAluno: [obs?.sujeitos?.[0]?.idAluno ?? null],
      papel: [obs?.sujeitos?.[0]?.papel ?? 'PROTAGONISTA']
    });
    if (obs) {
      this.form.get('escopo')?.disable();
      this.form.get('idTurma')?.disable();
      this.form.get('dataObservacao')?.disable();
    }
  }

  ngOnInit(): void {
    this.alunoService.listar(this.data.idInstituicao).subscribe({
      next: (data) => {
        this.alunos = data.filter(a => a.statusAluno === 'ATIVO');
        if (this.data.idAluno && !this.modoEdicao) {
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
