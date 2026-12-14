import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../../core/services/auth.service';
import { EscolaDoLogin } from '../../../core/models/auth.model';

/**
 * Login só com e-mail e senha: a escola é descoberta pela conta. Se a pessoa trabalha
 * em mais de uma escola com o mesmo e-mail, a tela pergunta em qual quer entrar.
 */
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
  /** Preenchido quando o e-mail tem conta em mais de uma escola. */
  escolas: EscolaDoLogin[] = [];

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.form = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      senha: ['', [Validators.required, Validators.minLength(8)]],
    });
  }

  entrar(idInstituicao?: number): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.carregando = true;
    this.erro = null;

    this.authService.login({
      email: this.email,
      senha: this.form.value.senha,
      ...(idInstituicao ? { idInstituicao } : {})
    }).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: (err: HttpErrorResponse) => {
        if (err.status === 409 && err.error?.mensagem === 'ESCOLHER_ESCOLA') {
          this.carregarEscolas();
          return;
        }
        this.carregando = false;
        this.erro = err.status === 401
          ? 'E-mail ou senha incorretos.'
          : 'Erro ao conectar com o servidor. Tente novamente.';
      }
    });
  }

  voltar(): void {
    this.escolas = [];
    this.erro = null;
  }

  campo(nome: string) {
    return this.form.get(nome);
  }

  private get email(): string {
    return String(this.form.value.email).trim().toLowerCase();
  }

  private carregarEscolas(): void {
    this.authService.escolasDoLogin(this.email, this.form.value.senha).subscribe({
      next: escolas => {
        this.carregando = false;
        this.escolas = escolas;
      },
      error: () => {
        this.carregando = false;
        this.erro = 'Erro ao conectar com o servidor. Tente novamente.';
      }
    });
  }
}
