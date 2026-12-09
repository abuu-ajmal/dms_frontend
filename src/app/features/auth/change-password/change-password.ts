import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/auth.service';
import { tr } from '../../../core/i18n.service';
import { errorText } from '../../../shared/errors';
import { Icon } from '../../../shared/icon/icon';
import { LangSwitch } from '../../../shared/lang-switch/lang-switch';
import { TPipe } from '../../../shared/t.pipe';

@Component({
  selector: 'app-change-password',
  imports: [FormsModule, Icon, LangSwitch, TPipe],
  templateUrl: './change-password.html',
})
export class ChangePassword {
  auth = inject(AuthService);
  router = inject(Router);

  current = '';
  password = '';
  confirm = '';
  busy = signal(false);
  error = signal('');
  forced = computed(() => this.auth.user()?.must_change_password ?? false);

  hasUpperLower = () => /[a-z]/.test(this.password) && /[A-Z]/.test(this.password);
  hasNumber = () => /\d/.test(this.password);
  hasSymbol = () => /[^A-Za-z0-9]/.test(this.password);
  score = () => [this.password.length >= 10, this.hasUpperLower(), this.hasNumber(), this.hasSymbol()].filter(Boolean).length;

  submit(): void {
    if (this.password !== this.confirm) {
      this.error.set(tr('The new passwords do not match.'));
      return;
    }
    this.busy.set(true);
    this.error.set('');
    this.auth.changePassword(this.current, this.password, this.confirm).subscribe({
      next: () => {
        this.current = this.password = this.confirm = '';
        this.router.navigate(['/']);
      },
      error: (e) => { this.error.set(errorText(e)); this.busy.set(false); },
    });
  }
}
