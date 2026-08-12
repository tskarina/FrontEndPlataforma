import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { AlunosRoutingModule } from './alunos-routing.module';
import { AlunoListComponent } from './aluno-list/aluno-list.component';

@NgModule({
  declarations: [AlunoListComponent],
  imports: [CommonModule, AlunosRoutingModule]
})
export class AlunosModule {}
