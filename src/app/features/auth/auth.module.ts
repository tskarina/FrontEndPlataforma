import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';

import { AuthRoutingModule } from './auth-routing.module';
import { LoginComponent } from './login/login.component';
import { CadastroEscolaComponent } from './cadastro/cadastro-escola.component';
import { RouterModule } from '@angular/router';
import { AceitarConviteComponent } from './convite/aceitar-convite.component';
import { EsqueciSenhaComponent } from './esqueci-senha/esqueci-senha.component';
import { NovaSenhaComponent } from './nova-senha/nova-senha.component';

@NgModule({
  declarations: [LoginComponent, CadastroEscolaComponent, AceitarConviteComponent, EsqueciSenhaComponent, NovaSenhaComponent],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    AuthRoutingModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
  ]
})
export class AuthModule {}
