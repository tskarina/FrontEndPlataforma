import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';

import { TurmasRoutingModule } from './turmas-routing.module';
import { TurmaListComponent } from './turma-list/turma-list.component';
import { TurmaRematriculaDialogComponent } from './turma-rematricula-dialog/turma-rematricula-dialog.component';

@NgModule({
  declarations: [TurmaListComponent, TurmaRematriculaDialogComponent],
  imports: [
    CommonModule,
    FormsModule,
    TurmasRoutingModule,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatDialogModule,
    MatSelectModule,
    MatFormFieldModule,
    MatProgressBarModule,
    MatSnackBarModule,
    MatTooltipModule,
  ]
})
export class TurmasModule {}
