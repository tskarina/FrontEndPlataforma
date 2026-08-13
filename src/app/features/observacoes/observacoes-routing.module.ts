import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ObservacaoListComponent } from './observacao-list/observacao-list.component';

const routes: Routes = [
  { path: '', component: ObservacaoListComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class ObservacoesRoutingModule {}
