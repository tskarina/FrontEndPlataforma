import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { NotificacaoService } from '../../core/services/notificacao.service';
import { AuthService } from '../../core/services/auth.service';
import { NotificacaoResponse } from '../../core/models/notificacao.model';

@Component({
  selector: 'app-notificacoes-panel',
  standalone: false,
  templateUrl: './notificacoes-panel.component.html',
  styleUrl: './notificacoes-panel.component.scss',
})
export class NotificacoesPanelComponent implements OnInit {
  notificacoes: NotificacaoResponse[] = [];
  carregando = true;
  private idUsuario!: number;

  constructor(
    private notificacaoService: NotificacaoService,
    private authService: AuthService,
    private dialogRef: MatDialogRef<NotificacoesPanelComponent>,
    private router: Router,
    private snack: MatSnackBar,
  ) {}

  ngOnInit(): void {
    const usuario = this.authService.getUsuarioLogado();
    if (!usuario) return;
    this.idUsuario = usuario.idUsuario;
    this.notificacaoService.listar(this.idUsuario).subscribe({
      next: lista => { this.notificacoes = lista; this.carregando = false; },
      error: () => { this.carregando = false; }
    });
  }

  marcarLida(n: NotificacaoResponse, event?: Event): void {
    event?.stopPropagation();
    if (n.lida) return;
    this.notificacaoService.marcarComoLida(n.id).subscribe({
      next: atualizada => {
        const idx = this.notificacoes.findIndex(x => x.id === n.id);
        if (idx >= 0) this.notificacoes[idx] = atualizada;
      }
    });
  }

  verIntervencao(n: NotificacaoResponse): void {
    this.marcarLida(n);
    // avisos sem intervenção (ex.: link de nova senha) só ficam marcados como lidos
    if (!n.idIntervencao) return;
    this.dialogRef.close();
    this.router.navigate(['/intervencoes']);
  }

  marcarTodasLidas(): void {
    this.notificacoes.filter(n => !n.lida).forEach(n => this.marcarLida(n));
    this.snack.open('Todas marcadas como lidas.', '', { duration: 2000 });
  }

  fechar(): void {
    this.dialogRef.close();
  }

  formatarDataHora(iso: string): string {
    return new Date(iso).toLocaleString('pt-BR', {
      day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
    });
  }

  get temNaoLidas(): boolean {
    return this.notificacoes.some(n => !n.lida);
  }

  get naoLidasCount(): number {
    return this.notificacoes.filter(n => !n.lida).length;
  }
}
