import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const blockSecretariaGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.getUsuarioLogado()?.role === 'SECRETARIA') {
    return router.createUrlTree(['/dashboard']);
  }
  return true;
};
