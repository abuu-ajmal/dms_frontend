import { Injectable, effect, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { I18nService } from './i18n.service';

/** Route titles are English keys; show them in the chosen language and update on language change. */
@Injectable({ providedIn: 'root' })
export class TranslatedTitleStrategy extends TitleStrategy {
  private title = inject(Title);
  private i18n = inject(I18nService);
  private key = '';

  constructor() {
    super();
    effect(() => {
      this.i18n.lang();
      this.apply();
    });
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    this.key = this.buildTitle(snapshot) ?? '';
    this.apply();
  }

  private apply(): void {
    const name = this.i18n.t('Device Management System');
    this.title.setTitle(this.key ? `${this.i18n.t(this.key)} · DMS` : `DMS · ${name}`);
  }
}
