import { Injectable, NgZone, inject } from '@angular/core';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

/** Signs the user out after a period without mouse, keyboard or touch activity. */
@Injectable({ providedIn: 'root' })
export class IdleService {
  private auth = inject(AuthService);
  private timer: ReturnType<typeof setTimeout> | null = null;
  private readonly events = ['mousemove', 'keydown', 'click', 'touchstart', 'scroll'];
  private readonly reset = () => this.restart();

  start(): void {
    this.events.forEach((e) => window.addEventListener(e, this.reset, { passive: true }));
    this.restart();
  }

  stop(): void {
    this.events.forEach((e) => window.removeEventListener(e, this.reset));
    if (this.timer) clearTimeout(this.timer);
  }

  private restart(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      if (this.auth.isLoggedIn()) this.auth.logout('idle');
    }, environment.idleTimeoutMinutes * 60_000);
  }
}
