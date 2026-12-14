import { Component, Input, OnChanges } from '@angular/core';
import { Observable, of } from 'rxjs';
import { FotoPerfilService } from '../../core/services/foto-perfil.service';
import { corDoAvatar, iniciaisDe, urlForma } from '../utils/avatares';

/**
 * Avatar redondo de uma pessoa: foto, forma abstrata ou iniciais (na cor padrão ou escolhida).
 * avatar = null | "cor:<nome>" | "abstrato-NN" | "foto:<versão>".
 */
@Component({
  selector: 'app-avatar',
  standalone: false,
  template: `
    <div class="av" [style.width.px]="tamanho" [style.height.px]="tamanho"
         [style.font-size.px]="tamanho * 0.36" [attr.aria-label]="nome" role="img"
         [style.background]="cor?.fundo" [style.color]="cor?.texto">
      <ng-container *ngIf="src$ | async as src; else semImagem">
        <img [src]="src" alt="" draggable="false" />
      </ng-container>
      <ng-template #semImagem>{{ iniciais }}</ng-template>
    </div>
  `,
  styles: [`
    :host { display: inline-block; flex-shrink: 0; line-height: 0; }
    .av {
      border-radius: 50%;
      overflow: hidden;
      display: grid;
      place-items: center;
      background: var(--c-primary-lt);
      color: var(--c-primary);
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-weight: 700;
      line-height: 1;
      user-select: none;
    }
    img { width: 100%; height: 100%; object-fit: cover; display: block; }
  `]
})
export class AvatarComponent implements OnChanges {
  @Input() nome: string | null | undefined = '';
  @Input() avatar: string | null | undefined = null;
  @Input() idUsuario: number | null | undefined = null;
  @Input() tamanho = 40;

  src$: Observable<string | null> = of(null);
  cor: { fundo: string; texto: string } | null = null;

  constructor(private fotos: FotoPerfilService) {}

  get iniciais(): string {
    return iniciaisDe(this.nome);
  }

  ngOnChanges(): void {
    const a = this.avatar;
    this.cor = corDoAvatar(a);
    if (!a || this.cor) {
      this.src$ = of(null);
    } else if (a.startsWith('foto:') && this.idUsuario) {
      this.src$ = this.fotos.urlFoto(this.idUsuario, a);
    } else if (!a.startsWith('foto')) {
      this.src$ = of(urlForma(a));
    } else {
      this.src$ = of(null);
    }
  }
}
