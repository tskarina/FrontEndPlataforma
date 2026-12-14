import { Component, ElementRef, Inject, OnDestroy, ViewChild } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Observable } from 'rxjs';
import { UsuarioService } from '../../../core/services/usuario.service';
import { CORES, FORMAS, iniciaisDe, urlForma } from '../../../shared/utils/avatares';

export interface AvatarDialogData {
  idUsuario: number;
  nome: string;
  avatar: string | null;
}

/**
 * Escolha = o que a pessoa marcou e ainda não salvou.
 * 'avatar' cobre as formas ("abstrato-NN") e as cores ("cor:<nome>"); null = iniciais padrão.
 */
type Escolha =
  | { tipo: 'atual' }
  | { tipo: 'avatar'; valor: string | null }
  | { tipo: 'foto'; dataUrl: string };

const LADO_RECORTE = 240;
const LADO_SAIDA = 512;
const MAX_ARQUIVO = 15 * 1024 * 1024;

@Component({
  selector: 'app-avatar-dialog',
  standalone: false,
  templateUrl: './avatar-dialog.component.html',
  styleUrl: './avatar-dialog.component.scss'
})
export class AvatarDialogComponent implements OnDestroy {
  readonly formas = FORMAS;
  readonly cores = CORES;
  readonly urlForma = urlForma;
  readonly ladoRecorte = LADO_RECORTE;

  @ViewChild('arquivo') arquivo?: ElementRef<HTMLInputElement>;

  escolha: Escolha = { tipo: 'atual' };
  salvando = false;
  erro = '';

  // ── recorte da foto ──
  recortando = false;
  imgUrl = '';
  private img?: HTMLImageElement;
  private escalaBase = 1;
  zoom = 1;
  offX = 0;
  offY = 0;
  private arrastando = false;
  private ultimoX = 0;
  private ultimoY = 0;

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: AvatarDialogData,
    private ref: MatDialogRef<AvatarDialogComponent, string | null | undefined>,
    private usuarioService: UsuarioService
  ) {}

  ngOnDestroy(): void {
    if (this.imgUrl) URL.revokeObjectURL(this.imgUrl);
  }

  // ── Prévia ──────────────────────────────────────────────────

  /** O avatar como ficaria, no formato que o app-avatar entende (foto nova vira data URL à parte). */
  get previaAvatar(): string | null {
    switch (this.escolha.tipo) {
      case 'atual': return this.data.avatar;
      case 'avatar': return this.escolha.valor;
      case 'foto': return null;
    }
  }

  get iniciais(): string {
    return iniciaisDe(this.data.nome);
  }

  /** O valor marcado agora (para destacar a opção certa). */
  private get valorMarcado(): string | null | undefined {
    if (this.escolha.tipo === 'atual') return this.data.avatar;
    if (this.escolha.tipo === 'avatar') return this.escolha.valor;
    return undefined;
  }

  marcado(valor: string | null): boolean {
    return this.valorMarcado === valor;
  }

  get previaFoto(): string | null {
    return this.escolha.tipo === 'foto' ? this.escolha.dataUrl : null;
  }

  get mudou(): boolean {
    if (this.escolha.tipo === 'atual') return false;
    if (this.escolha.tipo === 'avatar') return this.escolha.valor !== this.data.avatar;
    return true;
  }

  escolher(valor: string | null): void {
    this.erro = '';
    this.escolha = { tipo: 'avatar', valor };
  }

  // ── Foto ────────────────────────────────────────────────────

  abrirArquivo(): void {
    this.arquivo?.nativeElement.click();
  }

  arquivoEscolhido(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.erro = '';
    if (!file.type.startsWith('image/')) {
      this.erro = 'Escolha um arquivo de imagem (JPG ou PNG).';
      return;
    }
    if (file.size > MAX_ARQUIVO) {
      this.erro = 'Essa imagem é grande demais. Use uma de até 15 MB.';
      return;
    }
    if (this.imgUrl) URL.revokeObjectURL(this.imgUrl);
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      this.img = img;
      this.imgUrl = url;
      this.escalaBase = LADO_RECORTE / Math.min(img.naturalWidth, img.naturalHeight);
      this.zoom = 1;
      this.offX = (LADO_RECORTE - img.naturalWidth * this.escalaBase) / 2;
      this.offY = (LADO_RECORTE - img.naturalHeight * this.escalaBase) / 2;
      this.recortando = true;
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      this.erro = 'Não foi possível abrir essa imagem. Tente uma foto em JPG ou PNG.';
    };
    img.src = url;
  }

  get larguraImg(): number { return (this.img?.naturalWidth ?? 0) * this.escalaBase * this.zoom; }
  get alturaImg(): number { return (this.img?.naturalHeight ?? 0) * this.escalaBase * this.zoom; }

  mudarZoom(valor: number): void {
    // aproxima mantendo o centro do recorte no mesmo ponto da foto
    const centro = LADO_RECORTE / 2;
    const fator = valor / this.zoom;
    this.offX = centro - (centro - this.offX) * fator;
    this.offY = centro - (centro - this.offY) * fator;
    this.zoom = valor;
    this.limitar();
  }

  iniciarArraste(ev: PointerEvent): void {
    this.arrastando = true;
    this.ultimoX = ev.clientX;
    this.ultimoY = ev.clientY;
    (ev.target as HTMLElement).setPointerCapture(ev.pointerId);
  }

  arrastar(ev: PointerEvent): void {
    if (!this.arrastando) return;
    this.offX += ev.clientX - this.ultimoX;
    this.offY += ev.clientY - this.ultimoY;
    this.ultimoX = ev.clientX;
    this.ultimoY = ev.clientY;
    this.limitar();
  }

  soltar(): void {
    this.arrastando = false;
  }

  /** Setas do teclado também movem a foto. */
  teclaRecorte(ev: KeyboardEvent): void {
    const passo = ev.shiftKey ? 20 : 5;
    const mov: Record<string, [number, number]> = {
      ArrowLeft: [passo, 0], ArrowRight: [-passo, 0], ArrowUp: [0, passo], ArrowDown: [0, -passo]
    };
    const m = mov[ev.key];
    if (!m) return;
    ev.preventDefault();
    this.offX += m[0];
    this.offY += m[1];
    this.limitar();
  }

  private limitar(): void {
    this.offX = Math.min(0, Math.max(LADO_RECORTE - this.larguraImg, this.offX));
    this.offY = Math.min(0, Math.max(LADO_RECORTE - this.alturaImg, this.offY));
  }

  cancelarRecorte(): void {
    this.recortando = false;
  }

  usarRecorte(): void {
    if (!this.img) return;
    const escala = this.escalaBase * this.zoom;
    const canvas = document.createElement('canvas');
    canvas.width = LADO_SAIDA;
    canvas.height = LADO_SAIDA;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, LADO_SAIDA, LADO_SAIDA);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this.img, -this.offX / escala, -this.offY / escala,
      LADO_RECORTE / escala, LADO_RECORTE / escala, 0, 0, LADO_SAIDA, LADO_SAIDA);
    this.escolha = { tipo: 'foto', dataUrl: canvas.toDataURL('image/jpeg', 0.9) };
    this.recortando = false;
  }

  // ── Salvar ──────────────────────────────────────────────────

  salvar(): void {
    if (!this.mudou || this.salvando) return;
    this.salvando = true;
    this.erro = '';
    const e = this.escolha;
    let req: Observable<{ avatar: string } | void>;
    if (e.tipo === 'foto') req = this.usuarioService.enviarFoto(e.dataUrl);
    else if (e.tipo === 'avatar' && e.valor) req = this.usuarioService.escolherAvatar(e.valor);
    else req = this.usuarioService.usarIniciais();

    req.subscribe({
      next: (r) => this.ref.close(r ? r.avatar : null),
      error: (err: HttpErrorResponse) => {
        this.salvando = false;
        this.erro = err.error?.mensagem ?? 'Não foi possível salvar. Tente de novo.';
      }
    });
  }
}
