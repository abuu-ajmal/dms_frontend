import { TestBed } from '@angular/core/testing';
import { I18nService } from './i18n.service';

describe('I18nService', () => {
  it('fills placeholders whose names start the same (:to and :total)', () => {
    const i18n = TestBed.inject(I18nService);
    i18n.set('sw');
    expect(i18n.t('Showing :from–:to of :total', { from: 1, to: 10, total: 16 })).toBe('Inaonyesha 1–10 kati ya 16');
  });
});
