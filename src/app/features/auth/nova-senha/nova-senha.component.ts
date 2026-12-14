import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { EquipeService, NovaSenhaPublico } from '../../../core/services/equipe.service';

/** Abre o link de nova senha: a pessoa cria a senha e já entra. */
@Component({
  selector: 'app-nova-senha',
  standalone: false,
  templateUrl: './nova-senha.component.html',
  styleUrls: ['../login/login.component.scss', '../convite/aceitar-convite.component.scss']
})
export class NovaSenhaComponent implements OnInit {

  token = '';
  dados: NovaSenhaPublico | null = null;
  carregando = true;
  erroLink: string | null = null;
  erro: string | null = null;
  enviando = false;
  mostrarSenha = false;
  form: FormGroup;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private fb: FormBuilder,
    private equipeService: EquipeService,
  ) {
    this.form = this.fb.group({
      senha:     ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
      confirmar: ['', Validators.required],
    });
  }

  ngOnInit(): void {
    this.token = this.route.snapshot.paramMap.get('token') ?? '';
    this.equipeService.consultarNovaSenha(this.token).subscribe({
      next: d => { this.dados = d; this.carregando = false; },
      error: (err: HttpErrorResponse) => {
        this.carregando = false;
        this.erroLink = err.error?.mensagem ?? 'Não foi possível abrir o link. Tente de novo em instantes.';
      }
    });
  }

  get primeiroNome(): string {
    return (this.dados?.nome ?? '').split(' ')[0];
  }

  get senhasDiferentes(): boolean {
    const { senha, confirmar } = this.form.value;
    return !!confirmar && senha !== confirmar;
  }

  salvar(): void {
    if (this.form.invalid || this.senhasDiferentes) {
      this.form.markAllAsTouched();
      return;
    }
    this.enviando = true;
    this.erro = null;
    this.equipeService.definirNovaSenha(this.token, this.form.value.senha).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: (err: HttpErrorResponse) => {
        this.enviando = false;
        const corpo = err.error ?? {};
        this.erro = Array.isArray(corpo.campos)
          ? corpo.campos.map((c: { mensagem: string }) => c.mensagem).join(' · ')
          : corpo.mensagem ?? 'Não foi possível salvar a senha. Tente de novo.';
      }
    });
  }
}
