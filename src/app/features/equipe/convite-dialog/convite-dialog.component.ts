import { Component, Inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { HttpErrorResponse } from '@angular/common/http';
import { ConviteCriado, EquipeService } from '../../../core/services/equipe.service';
import { CARGOS, labelCargo } from '../../../shared/utils/rotulos';
import { formatarDataBr } from '../../../shared/utils/datas';

export interface ConviteDialogData {
  /** Quem está convidando: a secretaria não vê os cargos de direção e secretaria. */
  role: string;
  /** Quando vem de "Gerar novo link": o convite já renovado, direto no passo do link. */
  conviteRenovado?: ConviteCriado;
  /** Cargo já escolhido (ex.: vindo de "Convidar a secretaria"). */
  cargoInicial?: string;
}

/**
 * Passo 1: nome, e-mail e cargo. Passo 2: o link para copiar ou mandar pelo WhatsApp.
 */
@Component({
  selector: 'app-convite-dialog',
  standalone: false,
  templateUrl: './convite-dialog.component.html',
  styleUrl: './convite-dialog.component.scss'
})
export class ConviteDialogComponent {

  form: FormGroup;
  enviando = false;
  erro: string | null = null;
  criado: ConviteCriado | null = null;
  copiado = false;
  readonly cargos: typeof CARGOS;
  readonly labelCargo = labelCargo;

  constructor(
    private fb: FormBuilder,
    private equipeService: EquipeService,
    private dialogRef: MatDialogRef<ConviteDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: ConviteDialogData
  ) {
    this.cargos = data.role === 'DIRETOR' ? CARGOS : CARGOS.filter(c => c.valor !== 'DIRETOR' && c.valor !== 'SECRETARIA');
    this.form = this.fb.group({
      nome:         ['', [Validators.required, Validators.maxLength(255)]],
      email:        ['', [Validators.required, Validators.email]],
      cargoEscolar: [this.cargoPadrao(data.cargoInicial), Validators.required],
    });
    this.criado = data.conviteRenovado ?? null;
  }

  private cargoPadrao(cargoInicial?: string): string {
    if (cargoInicial && this.cargos.some(c => c.valor === cargoInicial)) return cargoInicial;
    return this.cargos.length === 1 ? this.cargos[0].valor : 'PROFESSOR_SALA';
  }

  get link(): string {
    return this.criado ? this.equipeService.linkDoConvite(this.criado.token) : '';
  }

  get primeiroNome(): string {
    return (this.criado?.nome ?? '').split(' ')[0];
  }

  get validade(): string {
    return this.criado ? formatarDataBr(this.criado.expiraEm.substring(0, 10)) : '';
  }

  /** Mensagem pronta para o WhatsApp. */
  get linkWhatsApp(): string {
    const texto = `Olá, ${this.primeiroNome}! Você foi convidada(o) para usar a Plataforma Pedagógica da escola. `
      + `Abra este link para criar sua senha (vale até ${this.validade}): ${this.link}`;
    return `https://wa.me/?text=${encodeURIComponent(texto)}`;
  }

  convidar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.enviando = true;
    this.erro = null;
    this.equipeService.convidar(this.form.value).subscribe({
      next: convite => {
        this.enviando = false;
        this.criado = convite;
      },
      error: (err: HttpErrorResponse) => {
        this.enviando = false;
        const corpo = err.error ?? {};
        this.erro = Array.isArray(corpo.campos)
          ? corpo.campos.map((c: { mensagem: string }) => c.mensagem).join(' · ')
          : corpo.mensagem ?? 'Não foi possível criar o convite. Tente de novo.';
      }
    });
  }

  copiar(): void {
    navigator.clipboard?.writeText(this.link).then(() => {
      this.copiado = true;
      setTimeout(() => this.copiado = false, 2500);
    });
  }

  fechar(): void {
    this.dialogRef.close(!!this.criado);
  }
}
