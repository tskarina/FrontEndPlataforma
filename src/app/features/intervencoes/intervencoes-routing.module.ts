import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { IntervencaoListComponent } from './intervencao-list/intervencao-list.component';

const routes: Routes = [
  { path: '', component: IntervencaoListComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class IntervencoesRoutingModule {}
