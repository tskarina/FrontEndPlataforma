import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AlunoListComponent } from './aluno-list/aluno-list.component';
import { AlunoPerfilComponent } from './aluno-perfil/aluno-perfil.component';

const routes: Routes = [
  { path: '', component: AlunoListComponent },
  { path: ':id', component: AlunoPerfilComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class AlunosRoutingModule {}
