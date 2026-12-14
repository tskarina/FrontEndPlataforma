import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { blockSecretariaGuard } from './core/guards/block-secretaria.guard';
import { ShellComponent } from './layout/shell/shell.component';

const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  {
    path: 'login',
    loadChildren: () => import('./features/auth/auth.module').then(m => m.AuthModule)
  },
  { path: 'cadastro', redirectTo: 'login/cadastro', pathMatch: 'full' },
  { path: 'convite/:token', redirectTo: 'login/convite/:token' },
  { path: 'nova-senha/:token', redirectTo: 'login/nova-senha/:token' },
  { path: 'esqueci-senha', redirectTo: 'login/esqueci-senha', pathMatch: 'full' },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      {
        path: 'dashboard',
        loadChildren: () => import('./features/dashboard/dashboard.module').then(m => m.DashboardModule)
      },
      {
        path: 'alunos',
        loadChildren: () => import('./features/alunos/alunos.module').then(m => m.AlunosModule)
      },
      {
        path: 'observacoes',
        canActivate: [blockSecretariaGuard],
        loadChildren: () => import('./features/observacoes/observacoes.module').then(m => m.ObservacoesModule)
      },
      {
        path: 'turmas',
        loadChildren: () => import('./features/turmas/turmas.module').then(m => m.TurmasModule)
      },
      {
        path: 'intervencoes',
        canActivate: [blockSecretariaGuard],
        loadChildren: () => import('./features/intervencoes/intervencoes.module').then(m => m.IntervencoesModule)
      },
      {
        path: 'perfil',
        loadChildren: () => import('./features/perfil/perfil.module').then(m => m.PerfilModule)
      },
      {
        path: 'equipe',
        loadChildren: () => import('./features/equipe/equipe.module').then(m => m.EquipeModule)
      },
      {
        path: 'agenda',
        canActivate: [blockSecretariaGuard],
        loadChildren: () => import('./features/agenda/agenda.module').then(m => m.AgendaModule)
      }
    ]
  },
  { path: '**', redirectTo: 'dashboard' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule {}
