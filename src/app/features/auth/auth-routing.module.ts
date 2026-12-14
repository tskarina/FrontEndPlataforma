import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LoginComponent } from './login/login.component';
import { CadastroEscolaComponent } from './cadastro/cadastro-escola.component';
import { AceitarConviteComponent } from './convite/aceitar-convite.component';
import { EsqueciSenhaComponent } from './esqueci-senha/esqueci-senha.component';
import { NovaSenhaComponent } from './nova-senha/nova-senha.component';

const routes: Routes = [
  { path: '', component: LoginComponent },
  { path: 'cadastro', component: CadastroEscolaComponent },
  { path: 'convite/:token', component: AceitarConviteComponent },
  { path: 'esqueci-senha', component: EsqueciSenhaComponent },
  { path: 'nova-senha/:token', component: NovaSenhaComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class AuthRoutingModule {}
