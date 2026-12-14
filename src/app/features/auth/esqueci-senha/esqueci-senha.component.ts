import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { EquipeService } from '../../../core/services/equipe.service';

/**
 * "Esqueci minha senha": registra o pedido para a escola. A secretaria ou a direção vê o
 * pedido na tela Equipe e manda um link de nova senha (sem depender de e-mail).
 */
@Component({
  selector: 'app-esqueci-senha',
  standalone: false,
  templateUrl: './esqueci-senha.component.html',
  styleUrls: ['../login/login.component.scss', '../convite/aceitar-convite.component.scss']
})
export class EsqueciSenhaComponent {

  form: FormGroup;
  enviando = false;
  enviado = false;
  erro: string | null = null;

  constructor(private fb: FormBuilder, private equipeService: EquipeService) {
    this.form = this.fb.group({ email: ['', [Validators.required, Validators.email]] });
  }

  pedir(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.enviando = true;
    this.erro = null;
    this.equipeService.pedirNovaSenha(String(this.form.value.email).trim().toLowerCase()).subscribe({
      next: () => { this.enviando = false; this.enviado = true; },
      error: () => {
        this.enviando = false;
        this.erro = 'Erro ao conectar com o servidor. Tente novamente.';
      }
    });
  }
}
