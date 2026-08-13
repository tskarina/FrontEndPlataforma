import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';

import { TurmasRoutingModule } from './turmas-routing.module';
import { TurmaListComponent } from './turma-list/turma-list.component';

@NgModule({
  declarations: [TurmaListComponent],
  imports: [
    CommonModule,
    TurmasRoutingModule,
    MatCardModule,
    MatIconModule,
  ]
})
export class TurmasModule {}
