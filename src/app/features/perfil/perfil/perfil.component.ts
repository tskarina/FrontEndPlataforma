import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { UsuarioService, Perfil } from '../../../core/services/usuario.service';
import { AuthService } from '../../../core/services/auth.service';
import { ConfirmDialogComponent } from '../../../shared/confirm-dialog/confirm-dialog.component';
import { FotoPerfilService } from '../../../core/services/foto-perfil.service';
import { AvatarDialogComponent, AvatarDialogData } from '../avatar-dialog/avatar-dialog.component';
import { PALETAS, Paleta, aplicarPaleta, paletaSalva } from '../../../shared/utils/paletas';
import { labelCargo, labelSerie } from '../../../shared/utils/rotulos';

function senhasIguais(control: AbstractControl): ValidationErrors | null {
  const nova = control.get('novaSenha')?.value;
  const confirmar = control.get('confirmarSenha')?.value;
  return nova && confirmar && nova !== confirmar ? { senhasDivergentes: true } : null;
}

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho',
  'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

@Component({
  selector: 'app-perfil',
  standalone: false,
  templateUrl: './perfil.component.html',
  styleUrl: './perfil.component.scss'
})
export class PerfilComponent implements OnInit {
  readonly labelCargo = labelCargo;
  readonly labelSerie = labelSerie;
  readonly PALETAS = PALETAS;
  paleta = paletaSalva();

  perfil: Perfil | null = null;
  carregando = true;
  erroCarregar = false;

  @ViewChild('campoNome') campoNome?: ElementRef<HTMLInputElement>;

  editandoNome = false;
  nomeEditado = '';
  salvandoNome = false;

  mostrarFormSenha = false;
  salvando = false;
  mostrarAtual = false;
  mostrarNova = false;
  mostrarConfirmar = false;

  formSenha: FormGroup;

  constructor(
    private fb: FormBuilder,
    private usuarioService: UsuarioService,
    private authService: AuthService,
    private router: Router,
    private dialog: MatDialog,
    private fotoPerfil: FotoPerfilService,
    private snack: MatSnackBar
  ) {
    this.formSenha = this.fb.group({
      senhaAtual: ['', Validators.required],
      novaSenha: ['', [Validators.required, Validators.minLength(8)]],
      confirmarSenha: ['', Validators.required]
    }, { validators: senhasIguais });
  }

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.carregando = true;
    this.erroCarregar = false;
    this.usuarioService.perfil().subscribe({
      next: (p) => { this.perfil = p; this.carregando = false; },
      error: () => { this.carregando = false; this.erroCarregar = true; }
    });
  }

  // ── Identidade ────────────────────────────────────────────────

  trocarAvatar(): void {
    if (!this.perfil) return;
    const data: AvatarDialogData = { idUsuario: this.perfil.id, nome: this.perfil.nome, avatar: this.perfil.avatar ?? null };
    this.dialog.open(AvatarDialogComponent, { data, width: '520px', maxWidth: '94vw', autoFocus: 'dialog' })
      .afterClosed().subscribe((avatar: string | null | undefined) => {
        if (avatar === undefined || !this.perfil) return;
        this.perfil.avatar = avatar;
        this.fotoPerfil.atualizarMeu({ avatar });
        this.snack.open('Avatar atualizado.', '', { duration: 3000 });
      });
  }

  get desde(): string {
    if (!this.perfil?.criadoEm) return '';
    const d = new Date(this.perfil.criadoEm);
    return `${MESES[d.getMonth()]} de ${d.getFullYear()}`;
  }

  get ehProfessor(): boolean {
    return this.perfil?.cargoEscolar?.startsWith('PROFESSOR') ?? false;
  }

  get ehGestao(): boolean {
    return ['COORDENADOR', 'ORIENTADOR', 'DIRETOR'].includes(this.perfil?.cargoEscolar ?? '');
  }

  get cuidaDaEquipe(): boolean {
    return ['SECRETARIA', 'DIRETOR'].includes(this.perfil?.cargoEscolar ?? '');
  }

  editarNome(): void {
    this.nomeEditado = this.perfil?.nome ?? '';
    this.editandoNome = true;
    setTimeout(() => this.campoNome?.nativeElement.select());
  }

  cancelarNome(): void {
    this.editandoNome = false;
  }

  get nomeValido(): boolean {
    const n = this.nomeEditado.trim().replace(/\s+/g, ' ');
    return n.length >= 3 && n.length <= 255 && n !== this.perfil?.nome;
  }

  salvarNome(): void {
    if (!this.nomeValido || this.salvandoNome) return;
    this.salvandoNome = true;
    const nome = this.nomeEditado.trim().replace(/\s+/g, ' ');
    this.usuarioService.alterarNome(nome).subscribe({
      next: () => {
        if (this.perfil) this.perfil.nome = nome;
        this.fotoPerfil.atualizarMeu({ nome });
        this.editandoNome = false;
        this.salvandoNome = false;
        this.snack.open('Nome atualizado.', '', { duration: 3000 });
      },
      error: (err: HttpErrorResponse) => {
        this.salvandoNome = false;
        const msg = err.error?.campos?.[0]?.mensagem ?? err.error?.mensagem ?? 'Não foi possível salvar o nome.';
        this.snack.open(msg, 'Fechar', { duration: 4000 });
      }
    });
  }

  // ── Aparência ─────────────────────────────────────────────────

  escolherPaleta(paleta: Paleta): void {
    this.paleta = paleta;
    aplicarPaleta(paleta);
  }

  // ── Segurança ─────────────────────────────────────────────────

  abrirFormSenha(): void {
    this.mostrarFormSenha = true;
  }

  fecharFormSenha(): void {
    this.mostrarFormSenha = false;
    this.formSenha.reset();
  }

  alterarSenha(): void {
    if (this.formSenha.invalid) return;
    this.salvando = true;
    const { senhaAtual, novaSenha } = this.formSenha.value;
    this.usuarioService.alterarSenha({ senhaAtual, novaSenha }).subscribe({
      next: () => {
        this.snack.open('Senha alterada. Use a nova senha da próxima vez que entrar.', '', { duration: 4000 });
        this.salvando = false;
        this.fecharFormSenha();
      },
      error: (err: HttpErrorResponse) => {
        this.salvando = false;
        const msg = err.status === 401
          ? 'A senha atual não confere.'
          : 'Não foi possível alterar a senha. Tente de novo.';
        this.snack.open(msg, 'Fechar', { duration: 5000 });
      }
    });
  }

  sairDeTodos(): void {
    this.dialog.open(ConfirmDialogComponent, {
      width: '400px',
      data: {
        titulo: 'Sair de todos os aparelhos',
        mensagem: 'Você sai daqui e de todos os outros computadores e celulares onde entrou. '
          + 'Depois é só entrar de novo com a sua senha.',
        labelConfirmar: 'Sair de todos'
      }
    }).afterClosed().subscribe(ok => {
      if (!ok) return;
      this.usuarioService.sairDeTodos().subscribe({
        next: () => {
          this.authService.limparSessao();
          this.fotoPerfil.limpar();
          this.router.navigate(['/login']);
        },
        error: () => this.snack.open('Não foi possível sair dos aparelhos. Tente de novo.', 'Fechar', { duration: 4000 })
      });
    });
  }
}
