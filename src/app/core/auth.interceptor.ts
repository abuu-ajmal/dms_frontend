import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';
import { I18nService } from './i18n.service';

/** Adds the bearer token to API calls only, and reacts to 401 / 403 from the API. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const i18n = inject(I18nService);
  const router = inject(Router);

  const isApi = req.url.startsWith(environment.apiUrl + '/');
  const token = isApi ? auth.token : null;
  // Every API call carries the chosen language; the token only when signed in.
  const headers: Record<string, string> = isApi ? { 'X-Locale': i18n.lang(), Accept: 'application/json' } : {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const request = isApi ? req.clone({ setHeaders: headers }) : req;

  return next(request).pipe(
    catchError((err: HttpErrorResponse) => {
      if (isApi && err.status === 401 && !req.url.endsWith('/auth/login')) {
        auth.clear();
        router.navigate(['/login'], { queryParams: { reason: 'expired' } });
      }
      if (isApi && err.status === 403 && err.error?.code === 'PASSWORD_CHANGE_REQUIRED') {
        router.navigate(['/change-password']);
      }
      return throwError(() => err);
    }),
  );
};
