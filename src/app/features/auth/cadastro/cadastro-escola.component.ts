import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService, CadastroEscolaResponse } from '../../../core/services/auth.service';

/**
 * "Cadastrar minha escola": cria a escola e a conta de quem a dirige, e já entra.
 * Ao final mostra o código da escola, que ainda é pedido no login.
 */
@Component({
  selector: 'app-cadastro-escola',
  standalone: false,
  templateUrl: './cadastro-escola.component.html',
  styleUrls: ['../login/login.component.scss', './cadastro-escola.component.scss']
})
export class CadastroEscolaComponent {

  form: FormGroup;
  erro: string | null = null;
  errosCampos: Record<string, string> = {};
  carregando = false;
  mostrarSenha = false;
  concluido: CadastroEscolaResponse | null = null;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.form = this.fb.group({
      nomeInstituicao:  ['', [Validators.required, Validators.maxLength(255)]],
      cnpj:             ['', [Validators.required, Validators.pattern(/^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/)]],
      nomeResponsavel:  ['', [Validators.required, Validators.maxLength(255)]],
      emailResponsavel: ['', [Validators.required, Validators.email]],
      senha:            ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    });
  }

  /** Formata o CNPJ enquanto a pessoa digita: 00.000.000/0000-00 */
  formatarCnpj(event: Event): void {
    const input = event.target as HTMLInputElement;
    const d = input.value.replace(/\D/g, '').slice(0, 14);
    let v = d;
    if (d.length > 12)      v = `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
    else if (d.length > 8)  v = `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8)}`;
    else if (d.length > 5)  v = `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5)}`;
    else if (d.length > 2)  v = `${d.slice(0, 2)}.${d.slice(2)}`;
    this.form.get('cnpj')?.setValue(v, { emitEvent: false });
    input.value = v;
  }

  cadastrar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.carregando = true;
    this.erro = null;
    this.errosCampos = {};

    this.authService.cadastrarEscola(this.form.value).subscribe({
      next: resposta => {
        this.carregando = false;
        this.concluido = resposta;
      },
      error: (err: HttpErrorResponse) => {
        this.carregando = false;
        const corpo = err.error ?? {};
        if (Array.isArray(corpo.campos)) {
          corpo.campos.forEach((c: { campo: string; mensagem: string }) => this.errosCampos[c.campo] = c.mensagem);
          this.erro = 'Confira os campos destacados.';
        } else if (err.status === 409 || err.status === 400) {
          this.erro = corpo.mensagem ?? 'Não foi possível cadastrar. Confira os dados.';
        } else {
          this.erro = 'Não foi possível falar com o servidor. Tente de novo em instantes.';
        }
      }
    });
  }

  entrar(): void {
    this.router.navigate(['/dashboard']);
  }

  campo(nome: string) {
    return this.form.get(nome);
  }
}
