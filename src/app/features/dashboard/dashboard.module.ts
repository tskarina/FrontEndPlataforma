import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';

import { DashboardRoutingModule } from './dashboard-routing.module';
import { DashboardComponent } from './dashboard/dashboard.component';
import { PrimeirosPassosComponent } from './primeiros-passos/primeiros-passos.component';
import { CasosUrgentesComponent } from './casos-urgentes/casos-urgentes.component';
import { OQueFazerComponent } from './o-que-fazer/o-que-fazer.component';

@NgModule({
  declarations: [DashboardComponent, PrimeirosPassosComponent, OQueFazerComponent, CasosUrgentesComponent],
  imports: [
    CommonModule,
    RouterModule,
    DashboardRoutingModule,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatTooltipModule,
  ]
})
export class DashboardModule {}
