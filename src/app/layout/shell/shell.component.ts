import { Component, HostListener, OnInit, ViewChild } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { MatSidenav } from '@angular/material/sidenav';
import { MatDialog } from '@angular/material/dialog';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { filter } from 'rxjs/operators';
import { AuthService } from '../../core/services/auth.service';
import { FotoPerfilService, MeuAvatar } from '../../core/services/foto-perfil.service';
import { UsuarioLogado } from '../../core/models/auth.model';
import { BuscaGlobalComponent } from '../busca-global/busca-global.component';

@Component({
  selector: 'app-shell',
  standalone: false,
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss'
})
export class ShellComponent implements OnInit {

  @ViewChild('sidenav') sidenav!: MatSidenav;

  usuario: UsuarioLogado | null = null;
  meu: MeuAvatar | null = null;
  isMobile = false;
  isDark = false;
  tituloPagina = 'Dashboard';

  private rotaTitulos: Record<string, string> = {
    '/dashboard':   'Dashboard',
    '/alunos':      'Alunos',
    '/observacoes': 'Observações',
    '/turmas':        'Turmas',
    '/intervencoes':  'Intervenções',
    '/perfil':        'Meu perfil',
    '/agenda':        'Agenda Pedagógica',
    '/equipe':        'Equipe',
  };

  constructor(
    private authService: AuthService,
    private router: Router,
    private breakpoint: BreakpointObserver,
    private dialog: MatDialog,
    private fotoPerfil: FotoPerfilService,
  ) {}

  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
      event.preventDefault();
      this.abrirBuscaGlobal();
    }
  }

  abrirBuscaGlobal(): void {
    const idInstituicao = this.usuario?.idInstituicao;
    if (!idInstituicao) return;
    this.dialog.open(BuscaGlobalComponent, {
      data: { idInstituicao },
      panelClass: 'busca-global-panel',
      maxWidth: '520px',
      width: '92vw',
    });
  }

  ngOnInit(): void {
    this.usuario = this.authService.getUsuarioLogado();
    this.fotoPerfil.meuAvatar$.subscribe(m => this.meu = m);
    this.fotoPerfil.carregarMeu();
    this.isDark = document.documentElement.classList.contains('dark');

    this.breakpoint.observe([Breakpoints.Handset]).subscribe(r => {
      this.isMobile = r.matches;
    });

    // A página pode ser aberta direto por um link (o shell nasce depois da primeira
    // navegação), então o título também é definido a partir da rota atual.
    this.atualizarTitulo(this.router.url);
    this.router.events
      .pipe(filter(e => e instanceof NavigationEnd))
      .subscribe((e: any) => {
        this.atualizarTitulo(e.urlAfterRedirects);
        if (this.isMobile) this.sidenav?.close();
      });
  }

  private atualizarTitulo(url: string): void {
    const key = Object.keys(this.rotaTitulos).find(k => url.startsWith(k));
    this.tituloPagina = key ? this.rotaTitulos[key] : 'Plataforma';
  }

  /** Secretaria e direção gerenciam a equipe; coordenação e orientação consultam. */
  get veEquipe(): boolean {
    return ['SECRETARIA', 'DIRETOR', 'COORDENADOR', 'ORIENTADOR'].includes(this.usuario?.role ?? '');
  }

  get isSecretaria(): boolean {
    return this.usuario?.role === 'SECRETARIA';
  }

  get roleLabel(): string {
    const map: Record<string, string> = {
      PROFESSOR:    'Professor(a)',
      COORDENADOR:  'Coordenador(a)',
      ORIENTADOR:   'Orientador(a)',
      DIRETOR:      'Diretor(a)',
      SECRETARIA:   'Secretaria',
    };
    return map[this.usuario?.role ?? ''] ?? this.usuario?.role ?? '';
  }

  toggleTema(): void {
    this.isDark = !this.isDark;
    document.documentElement.classList.toggle('dark', this.isDark);
    localStorage.setItem('theme', this.isDark ? 'dark' : 'light');
  }

  sair(): void {
    this.authService.logout().subscribe();
    this.fotoPerfil.limpar();
    this.router.navigate(['/login']);
  }
}
