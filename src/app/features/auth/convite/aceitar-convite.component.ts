import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { ConvitePublico, EquipeService } from '../../../core/services/equipe.service';
import { labelCargo } from '../../../shared/utils/rotulos';

/**
 * Primeiro acesso de quem foi convidado: o nome, o e-mail e o cargo já vêm do convite;
 * a pessoa só cria a senha e entra.
 */
@Component({
  selector: 'app-aceitar-convite',
  standalone: false,
  templateUrl: './aceitar-convite.component.html',
  styleUrls: ['../login/login.component.scss', './aceitar-convite.component.scss']
})
export class AceitarConviteComponent implements OnInit {

  token = '';
  convite: ConvitePublico | null = null;
  carregando = true;
  /** Link inválido, expirado ou já usado: mostra só a mensagem. */
  erroLink: string | null = null;
  erro: string | null = null;
  enviando = false;
  mostrarSenha = false;
  form: FormGroup;
  readonly labelCargo = labelCargo;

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
    this.equipeService.consultarConvite(this.token).subscribe({
      next: c => {
        this.convite = c;
        this.carregando = false;
      },
      error: (err: HttpErrorResponse) => {
        this.carregando = false;
        this.erroLink = err.error?.mensagem ?? 'Não foi possível abrir o convite. Tente de novo em instantes.';
      }
    });
  }

  get primeiroNome(): string {
    return (this.convite?.nome ?? '').split(' ')[0];
  }

  get senhasDiferentes(): boolean {
    const { senha, confirmar } = this.form.value;
    return !!confirmar && senha !== confirmar;
  }

  criarSenha(): void {
    if (this.form.invalid || this.senhasDiferentes) {
      this.form.markAllAsTouched();
      return;
    }
    this.enviando = true;
    this.erro = null;
    this.equipeService.aceitarConvite(this.token, this.form.value.senha).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: (err: HttpErrorResponse) => {
        this.enviando = false;
        const corpo = err.error ?? {};
        this.erro = Array.isArray(corpo.campos)
          ? corpo.campos.map((c: { mensagem: string }) => c.mensagem).join(' · ')
          : corpo.mensagem ?? 'Não foi possível criar a senha. Tente de novo.';
      }
    });
  }
}
