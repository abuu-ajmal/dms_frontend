import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { ApiService } from './api.service';
import { Role, User } from './models';

const TOKEN_KEY = 'dms.token';
const EXPIRES_KEY = 'dms.expires';

/**
 * Holds the session. The token lives in sessionStorage (cleared when the tab
 * closes, never shared across tabs) and is only sent to the API origin.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private api = inject(ApiService);
  private router = inject(Router);

  readonly user = signal<User | null>(null);
  readonly isLoggedIn = computed(() => this.user() !== null);
  readonly role = computed(() => this.user()?.role ?? null);

  get token(): string | null {
    const token = sessionStorage.getItem(TOKEN_KEY);
    const expires = Number(sessionStorage.getItem(EXPIRES_KEY) ?? 0);
    if (!token || Date.now() >= expires) {
      this.clear();
      return null;
    }
    return token;
  }

  login(email: string, password: string): Observable<{ token: string; expires_at: string; user: User }> {
    return this.api.post<{ token: string; expires_at: string; user: User }>('auth/login', { email, password }).pipe(
      tap((res) => {
        sessionStorage.setItem(TOKEN_KEY, res.token);
        sessionStorage.setItem(EXPIRES_KEY, String(new Date(res.expires_at).getTime()));
        this.user.set(res.user);
      }),
    );
  }

  /** Called once at start-up to restore the session from a valid token. */
  restore(): Promise<void> {
    if (!this.token) return Promise.resolve();
    return new Promise((resolve) => {
      this.api.get<{ data: User }>('auth/me').subscribe({
        next: (res) => { this.user.set(res.data); resolve(); },
        error: () => { this.clear(); resolve(); },
      });
    });
  }

  refreshMe(): void {
    this.api.get<{ data: User }>('auth/me').subscribe((res) => this.user.set(res.data));
  }

  changePassword(current_password: string, password: string, password_confirmation: string) {
    return this.api.post<{ message: string }>('auth/change-password', { current_password, password, password_confirmation }).pipe(
      tap(() => {
        const u = this.user();
        if (u) this.user.set({ ...u, must_change_password: false });
      }),
    );
  }

  logout(reason?: 'idle' | 'expired'): void {
    if (this.token) {
      this.api.post('auth/logout').subscribe({ error: () => undefined });
    }
    this.clear();
    this.router.navigate(['/login'], { queryParams: reason ? { reason } : {} });
  }

  /** Local sign-out without calling the API (token already invalid). */
  clear(): void {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(EXPIRES_KEY);
    this.user.set(null);
  }

  hasRole(...roles: Role[]): boolean {
    const r = this.role();
    return r !== null && roles.includes(r);
  }
}
