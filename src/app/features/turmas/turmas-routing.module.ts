import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { conselhoGuard } from '../../core/guards/conselho.guard';
import { TurmaConselhoComponent } from './turma-conselho/turma-conselho.component';
import { TurmaListComponent } from './turma-list/turma-list.component';

const routes: Routes = [
  { path: '', component: TurmaListComponent },
  {
    path: ':id/conselho',
    component: TurmaConselhoComponent,
    canActivate: [conselhoGuard],
    canDeactivate: [(tela: TurmaConselhoComponent) => tela.podeSair()],
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class TurmasRoutingModule {}
