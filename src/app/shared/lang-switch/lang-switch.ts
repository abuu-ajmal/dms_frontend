import { Component, inject } from '@angular/core';
import { AuthService } from '../../core/auth.service';
import { I18nService } from '../../core/i18n.service';

@Component({
  selector: 'app-lang-switch',
  templateUrl: './lang-switch.html',
})
export class LangSwitch {
  i18n = inject(I18nService);
  private auth = inject(AuthService);

  /** Data from the server (device types, statuses, roles) comes in the chosen language, so reload it. */
  choose(lang: 'sw' | 'en'): void {
    if (lang === this.i18n.lang()) return;
    this.i18n.set(lang);
    if (this.auth.isLoggedIn()) window.location.reload();
  }
}
