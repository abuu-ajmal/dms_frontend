import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { Role } from './models';

/** Signed in, and no pending password change. (UI only: the API enforces every rule.) */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const user = auth.user();
  // Remember where the user was going (e.g. a scanned QR link) and return there after sign-in.
  if (!user) return router.createUrlTree(['/login'], { queryParams: state.url && state.url !== '/' ? { returnUrl: state.url } : {} });
  if (user.must_change_password) return router.createUrlTree(['/change-password']);
  return true;
};

export const signedInGuard: CanActivateFn = () =>
  inject(AuthService).isLoggedIn() || inject(Router).createUrlTree(['/login']);

export const guestGuard: CanActivateFn = () =>
  !inject(AuthService).isLoggedIn() || inject(Router).createUrlTree(['/']);

export const roleGuard = (...roles: Role[]): CanActivateFn => () =>
  inject(AuthService).hasRole(...roles) || inject(Router).createUrlTree(['/']);
