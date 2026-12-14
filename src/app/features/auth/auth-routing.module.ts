import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LoginComponent } from './login/login.component';
import { CadastroEscolaComponent } from './cadastro/cadastro-escola.component';
import { AceitarConviteComponent } from './convite/aceitar-convite.component';

const routes: Routes = [
  { path: '', component: LoginComponent },
  { path: 'cadastro', component: CadastroEscolaComponent },
  { path: 'convite/:token', component: AceitarConviteComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class AuthRoutingModule {}
