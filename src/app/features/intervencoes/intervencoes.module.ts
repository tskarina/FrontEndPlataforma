import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDialogModule } from '@angular/material/dialog';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatMenuModule } from '@angular/material/menu';

import { SharedModule } from '../../shared/shared.module';
import { IntervencoesRoutingModule } from './intervencoes-routing.module';
import { IntervencaoListComponent } from './intervencao-list/intervencao-list.component';
import { IntervencaoDialogComponent } from './intervencao-dialog/intervencao-dialog.component';
import { IntervencaoAcaoDialogComponent } from './intervencao-acao-dialog/intervencao-acao-dialog.component';

@NgModule({
  declarations: [IntervencaoListComponent, IntervencaoDialogComponent, IntervencaoAcaoDialogComponent],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    SharedModule,
    IntervencoesRoutingModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDialogModule,
    MatSnackBarModule,
    MatMenuModule,
    MatButtonToggleModule,
  ]
})
export class IntervencoesModule {}
