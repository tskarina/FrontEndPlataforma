import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';
import { EquipeService, LinkNovaSenha } from '../../../core/services/equipe.service';
import { formatarDataBr } from '../../../shared/utils/datas';

/** Mostra o link de nova senha recém-gerado, para copiar ou mandar pelo WhatsApp. */
@Component({
  selector: 'app-link-senha-dialog',
  standalone: false,
  templateUrl: './link-senha-dialog.component.html',
  styleUrl: '../convite-dialog/convite-dialog.component.scss'
})
export class LinkSenhaDialogComponent {

  copiado = false;

  constructor(
    private equipeService: EquipeService,
    @Inject(MAT_DIALOG_DATA) public data: LinkNovaSenha,
  ) {}

  get link(): string {
    return this.equipeService.linkNovaSenha(this.data.token);
  }

  get primeiroNome(): string {
    return this.data.nome.split(' ')[0];
  }

  get validade(): string {
    const [d, h] = this.data.expiraEm.split('T');
    return `${formatarDataBr(d)} às ${h.substring(0, 5)}`;
  }

  get linkWhatsApp(): string {
    const texto = `Olá, ${this.primeiroNome}! Este é o link para criar uma senha nova na Plataforma Pedagógica `
      + `(vale até ${this.validade}): ${this.link}`;
    return `https://wa.me/?text=${encodeURIComponent(texto)}`;
  }

  copiar(): void {
    navigator.clipboard?.writeText(this.link).then(() => {
      this.copiado = true;
      setTimeout(() => this.copiado = false, 2500);
    });
  }
}
