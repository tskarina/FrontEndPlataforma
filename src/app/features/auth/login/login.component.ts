import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, CODIGO_ESCOLA_KEY } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: false,
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent {

  form: FormGroup;
  erro: string | null = null;
  carregando = false;
  mostrarSenha = false;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.form = this.fb.group({
      email:         ['', [Validators.required, Validators.email]],
      senha:         ['', [Validators.required, Validators.minLength(8)]],
      idInstituicao: [localStorage.getItem(CODIGO_ESCOLA_KEY) ?? '', [Validators.required, Validators.min(1)]]
    });
  }

  entrar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.carregando = true;
    this.erro = null;

    this.authService.login({
      email:         String(this.form.value.email).trim().toLowerCase(),
      senha:         this.form.value.senha,
      idInstituicao: Number(this.form.value.idInstituicao)
    }).subscribe({
      next: () => {
        localStorage.setItem(CODIGO_ESCOLA_KEY, String(this.form.value.idInstituicao));
        this.router.navigate(['/dashboard']);
      },
      error: err => {
        this.carregando = false;
        this.erro = err.status === 401
          ? 'E-mail, senha ou código da instituição incorretos.'
          : 'Erro ao conectar com o servidor. Tente novamente.';
      }
    });
  }

  campo(nome: string) {
    return this.form.get(nome);
  }
}
