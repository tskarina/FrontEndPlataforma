import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../../core/services/auth.service';
import { EquipeService, MembroEquipe } from '../../../core/services/equipe.service';
import { ConviteDialogComponent, ConviteDialogData } from '../convite-dialog/convite-dialog.component';
import { ConfirmDialogComponent } from '../../../shared/confirm-dialog/confirm-dialog.component';
import { labelCargo } from '../../../shared/utils/rotulos';
import { formatarDataBr } from '../../../shared/utils/datas';

/** Tela "Equipe": quem já usa a plataforma e quem foi convidado. */
@Component({
  selector: 'app-equipe-list',
  standalone: false,
  templateUrl: './equipe-list.component.html',
  styleUrl: './equipe-list.component.scss'
})
export class EquipeListComponent implements OnInit {

  carregando = true;
  convites: MembroEquipe[] = [];
  pessoas: MembroEquipe[] = [];
  role = '';
  readonly labelCargo = labelCargo;

  constructor(
    private equipeService: EquipeService,
    private authService: AuthService,
    private dialog: MatDialog,
    private snack: MatSnackBar,
    private route: ActivatedRoute,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.role = this.authService.getUsuarioLogado()?.role ?? '';
    this.carregar();
    // Atalho dos "Primeiros passos": ?convidar=true ou ?convidar=CARGO já abre o convite.
    const convidar = this.route.snapshot.queryParamMap.get('convidar');
    if (this.podeConvidar && convidar) {
      this.router.navigate([], { queryParams: {}, replaceUrl: true });
      setTimeout(() => this.convidar(convidar === 'true' ? undefined : convidar), 300);
    }
  }

  /** Secretaria (professores) e direção (todos) convidam; coordenação e orientação só veem. */
  get podeConvidar(): boolean {
    return this.role === 'SECRETARIA' || this.role === 'DIRETOR';
  }

  carregar(): void {
    this.carregando = true;
    this.equipeService.listar().subscribe({
      next: lista => {
        this.convites = lista.filter(m => m.tipo === 'CONVITE');
        this.pessoas = lista.filter(m => m.tipo === 'USUARIO');
        this.carregando = false;
      },
      error: () => {
        this.carregando = false;
        this.snack.open('Não foi possível carregar a equipe.', 'Fechar', { duration: 4000 });
      }
    });
  }

  convidar(cargoInicial?: string): void {
    this.abrirDialog({ role: this.role, cargoInicial });
  }

  gerarNovoLink(convite: MembroEquipe): void {
    this.equipeService.renovar(convite.id).subscribe({
      next: renovado => this.abrirDialog({ role: this.role, conviteRenovado: renovado }),
      error: (err: HttpErrorResponse) =>
        this.snack.open(err.error?.mensagem ?? 'Não foi possível gerar o link.', 'Fechar', { duration: 4000 })
    });
  }

  cancelar(convite: MembroEquipe): void {
    this.dialog.open(ConfirmDialogComponent, {
      width: '380px',
      data: {
        titulo: 'Cancelar convite',
        mensagem: `O link enviado para ${convite.nome} deixa de funcionar. Você pode convidar de novo depois.`,
        labelConfirmar: 'Cancelar convite'
      }
    }).afterClosed().subscribe(ok => {
      if (!ok) return;
      this.equipeService.cancelar(convite.id).subscribe({
        next: () => {
          this.snack.open('Convite cancelado.', '', { duration: 3000 });
          this.carregar();
        },
        error: (err: HttpErrorResponse) =>
          this.snack.open(err.error?.mensagem ?? 'Não foi possível cancelar.', 'Fechar', { duration: 4000 })
      });
    });
  }

  desativar(pessoa: MembroEquipe): void {
    this.dialog.open(ConfirmDialogComponent, {
      width: '400px',
      data: {
        titulo: `Desativar o acesso de ${pessoa.nome}?`,
        mensagem: 'A pessoa não consegue mais entrar na plataforma. Tudo o que ela registrou continua '
          + 'guardado, e você pode reativar o acesso quando quiser.',
        labelConfirmar: 'Desativar acesso'
      }
    }).afterClosed().subscribe(ok => {
      if (!ok) return;
      this.equipeService.desativar(pessoa.id).subscribe({
        next: () => {
          this.snack.open(`Acesso de ${pessoa.nome} desativado.`, '', { duration: 3000 });
          this.carregar();
        },
        error: (err: HttpErrorResponse) =>
          this.snack.open(err.error?.mensagem ?? 'Não foi possível desativar.', 'Fechar', { duration: 4000 })
      });
    });
  }

  reativar(pessoa: MembroEquipe): void {
    this.equipeService.reativar(pessoa.id).subscribe({
      next: () => {
        this.snack.open(`Acesso de ${pessoa.nome} reativado.`, '', { duration: 3000 });
        this.carregar();
      },
      error: (err: HttpErrorResponse) =>
        this.snack.open(err.error?.mensagem ?? 'Não foi possível reativar.', 'Fechar', { duration: 4000 })
    });
  }

  iniciais(nome: string): string {
    const partes = nome.trim().split(/\s+/);
    return ((partes[0]?.[0] ?? '') + (partes.length > 1 ? partes[partes.length - 1][0] : '')).toUpperCase();
  }

  textoSituacao(m: MembroEquipe): string {
    switch (m.situacao) {
      case 'CONVITE_ENVIADO':  return `Convite enviado · vale até ${this.data(m.expiraEm)}`;
      case 'CONVITE_EXPIRADO': return 'Convite expirado';
      case 'DESATIVADO':       return 'Desativado';
      default:                 return 'Ativo';
    }
  }

  private data(iso: string | null): string {
    return iso ? formatarDataBr(iso.substring(0, 10)) : '';
  }

  private abrirDialog(data: ConviteDialogData): void {
    this.dialog.open(ConviteDialogComponent, { width: '520px', maxWidth: '94vw', data })
      .afterClosed().subscribe(() => this.carregar());
  }
}
