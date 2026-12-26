import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/** Quem participa do conselho de classe. A API confere de novo. */
export const PAPEIS_CONSELHO = ['COORDENADOR', 'ORIENTADOR', 'DIRETOR'];

export const conselhoGuard: CanActivateFn = () => {
  const role = inject(AuthService).getUsuarioLogado()?.role ?? '';
  return PAPEIS_CONSELHO.includes(role) || inject(Router).createUrlTree(['/turmas']);
};
