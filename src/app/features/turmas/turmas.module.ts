import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';

import { TurmasRoutingModule } from './turmas-routing.module';
import { TurmaListComponent } from './turma-list/turma-list.component';
import { TurmaRematriculaDialogComponent } from './turma-rematricula-dialog/turma-rematricula-dialog.component';
import { TurmaAlunosDialogComponent } from './turma-alunos-dialog/turma-alunos-dialog.component';
import { TurmaDialogComponent } from './turma-dialog/turma-dialog.component';
import { TurmaMapaDialogComponent } from './turma-mapa-dialog/turma-mapa-dialog.component';
import { AnelAcompanhamentoComponent } from '../../shared/components/anel-acompanhamento/anel-acompanhamento.component';
import { TurmaChamadaDialogComponent } from './turma-chamada-dialog/turma-chamada-dialog.component';
import { TurmaConselhoComponent } from './turma-conselho/turma-conselho.component';
import { TurmaNotasDialogComponent } from './turma-notas-dialog/turma-notas-dialog.component';

@NgModule({
  declarations: [
    TurmaListComponent,
    TurmaRematriculaDialogComponent,
    TurmaAlunosDialogComponent,
    TurmaDialogComponent,
    TurmaNotasDialogComponent,
    TurmaChamadaDialogComponent,
    TurmaMapaDialogComponent,
    TurmaConselhoComponent,
  ],
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    ReactiveFormsModule,
    TurmasRoutingModule,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatDialogModule,
    MatSelectModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
    MatSnackBarModule,
    MatTooltipModule,
    AnelAcompanhamentoComponent,
  ]
})
export class TurmasModule {}
