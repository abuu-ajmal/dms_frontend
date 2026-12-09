import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../core/auth.service';
import { errorText } from '../../../shared/errors';
import { Icon } from '../../../shared/icon/icon';
import { LangSwitch } from '../../../shared/lang-switch/lang-switch';
import { TPipe } from '../../../shared/t.pipe';

@Component({
  selector: 'app-login',
  imports: [FormsModule, Icon, LangSwitch, TPipe],
  templateUrl: './login.html',
})
export class Login {
  private auth = inject(AuthService);
  private router = inject(Router);

  year = new Date().getFullYear();
  email = '';
  password = '';
  show = signal(false);
  /** Ministry logo from public/assets/logo.png; the device picture is shown until that file exists. */
  logoOk = signal(true);
  busy = signal(false);
  error = signal('');
  notice = ({
    idle: 'You were signed out after a period of inactivity.',
    expired: 'Your session has ended. Please sign in again.',
  } as Record<string, string>)[inject(ActivatedRoute).snapshot.queryParamMap.get('reason') ?? ''] ?? '';

  private returnUrl = inject(ActivatedRoute).snapshot.queryParamMap.get('returnUrl') ?? '';

  /** Only same-site paths, never another site (stops open redirects). */
  private safeReturnUrl(): string {
    const u = this.returnUrl;
    return u.startsWith('/') && !u.startsWith('//') && !u.includes('\\') && !u.startsWith('/login') ? u : '/';
  }

  submit(): void {
    this.busy.set(true);
    this.error.set('');
    this.auth.login(this.email.trim(), this.password).subscribe({
      next: (res) => {
        this.password = '';
        if (res.user.must_change_password) this.router.navigate(['/change-password']);
        else this.router.navigateByUrl(this.safeReturnUrl());
      },
      error: (e) => {
        this.password = '';
        this.error.set(errorText(e));
        this.busy.set(false);
      },
    });
  }
}
