import { Component, HostListener, OnInit, ViewChild } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { MatSidenav } from '@angular/material/sidenav';
import { MatDialog } from '@angular/material/dialog';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { filter } from 'rxjs/operators';
import { AuthService } from '../../core/services/auth.service';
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
  isMobile = false;
  isDark = false;
  tituloPagina = 'Dashboard';

  private rotaTitulos: Record<string, string> = {
    '/dashboard':   'Dashboard',
    '/alunos':      'Alunos',
    '/observacoes': 'Observações',
    '/turmas':        'Turmas',
    '/intervencoes':  'Intervenções',
    '/perfil':        'Meu Perfil',
    '/agenda':        'Agenda Pedagógica',
  };

  constructor(
    private authService: AuthService,
    private router: Router,
    private breakpoint: BreakpointObserver,
    private dialog: MatDialog,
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
    this.isDark = document.documentElement.classList.contains('dark');

    this.breakpoint.observe([Breakpoints.Handset]).subscribe(r => {
      this.isMobile = r.matches;
    });

    this.router.events
      .pipe(filter(e => e instanceof NavigationEnd))
      .subscribe((e: any) => {
        const key = Object.keys(this.rotaTitulos).find(k => e.urlAfterRedirects.startsWith(k));
        this.tituloPagina = key ? this.rotaTitulos[key] : 'Plataforma';
        if (this.isMobile) this.sidenav?.close();
      });
  }

  get iniciais(): string {
    const email = this.usuario?.email ?? '';
    return email.substring(0, 2).toUpperCase();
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
    this.router.navigate(['/login']);
  }
}
