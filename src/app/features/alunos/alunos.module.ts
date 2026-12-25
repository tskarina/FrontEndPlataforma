import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDialogModule } from '@angular/material/dialog';
import { MatMenuModule } from '@angular/material/menu';
import { MatChipsModule } from '@angular/material/chips';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatBottomSheetModule } from '@angular/material/bottom-sheet';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressBarModule } from '@angular/material/progress-bar';

import { AnelAcompanhamentoComponent } from '../../shared/components/anel-acompanhamento/anel-acompanhamento.component';
import { AlunosRoutingModule } from './alunos-routing.module';
import { AlunoListComponent } from './aluno-list/aluno-list.component';
import { AlunoDialogComponent } from './aluno-dialog/aluno-dialog.component';
import { AlunoDetalheComponent } from './aluno-detalhe/aluno-detalhe.component';
import { AlunoTrocarTurmaDialogComponent } from './aluno-trocar-turma-dialog/aluno-trocar-turma-dialog.component';
import { AlunoImportarDialogComponent } from './aluno-importar-dialog/aluno-importar-dialog.component';

@NgModule({
  declarations: [AlunoListComponent, AlunoDialogComponent, AlunoDetalheComponent, AlunoTrocarTurmaDialogComponent, AlunoImportarDialogComponent],
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    ReactiveFormsModule,
    AlunosRoutingModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatDialogModule,
    MatMenuModule,
    MatChipsModule,
    MatSnackBarModule,
    MatSelectModule,
    MatBottomSheetModule,
    MatDividerModule,
    MatTooltipModule,
    MatProgressBarModule,
    AnelAcompanhamentoComponent,
  ]
})
export class AlunosModule {}
