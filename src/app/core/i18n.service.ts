import { Injectable, signal } from '@angular/core';
import { SW } from './i18n.sw';

export type Lang = 'sw' | 'en';
const KEY = 'dms.lang';

/**
 * Runtime translation. Keys are the English texts; English shows the key,
 * Kiswahili looks it up in SW. Parameters use :name placeholders.
 */
let current: I18nService | null = null;

/** Translate outside components (for example in error helpers). */
export function tr(key: string, params?: Record<string, string | number | null | undefined>): string {
  return current ? current.t(key, params) : key;
}

/** Kiswahili text -> English key, so values saved in Kiswahili read in English too. */
const REVERSE = new Map<string, string>(Object.entries(SW).filter(([en, sw]) => en !== sw && !/:[a-z]/.test(en)).map(([en, sw]) => [sw, en]));

@Injectable({ providedIn: 'root' })
export class I18nService {
  readonly lang = signal<Lang>(this.initial());

  constructor() {
    current = this;
  }

  set(lang: Lang): void {
    this.lang.set(lang);
    localStorage.setItem(KEY, lang);
    document.documentElement.lang = lang;
  }

  t(key: string, params?: Record<string, string | number | null | undefined>): string {
    let text = this.lang() === 'sw' ? (SW[key] ?? key) : (REVERSE.get(key) ?? key);
    if (params) {
      // Longest names first, so ':to' does not replace part of ':total'.
      const entries = Object.entries(params).sort(([a], [b]) => b.length - a.length);
      for (const [k, v] of entries) text = text.split(`:${k}`).join(String(v ?? ''));
    }
    return text;
  }

  /** Locale id for Angular date formatting. */
  locale(): string {
    return this.lang() === 'sw' ? 'sw' : 'en-GB';
  }

  private initial(): Lang {
    const saved = localStorage.getItem(KEY);
    const lang: Lang = saved === 'en' || saved === 'sw' ? saved : 'sw';
    document.documentElement.lang = lang;
    return lang;
  }
}
