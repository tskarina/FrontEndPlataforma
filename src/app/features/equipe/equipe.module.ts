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
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { FormsModule } from '@angular/forms';
import { SharedModule } from '../../shared/shared.module';
import { EquipeRoutingModule } from './equipe-routing.module';
import { EquipeListComponent } from './equipe-list/equipe-list.component';
import { ConviteDialogComponent } from './convite-dialog/convite-dialog.component';
import { TurmasProfessorDialogComponent } from './turmas-professor-dialog/turmas-professor-dialog.component';
import { LinkSenhaDialogComponent } from './link-senha-dialog/link-senha-dialog.component';

@NgModule({
  declarations: [EquipeListComponent, ConviteDialogComponent, TurmasProfessorDialogComponent, LinkSenhaDialogComponent],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    MatAutocompleteModule,
    SharedModule,
    EquipeRoutingModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDialogModule,
    MatSnackBarModule,
    MatMenuModule,
    MatTooltipModule,
  ]
})
export class EquipeModule {}
