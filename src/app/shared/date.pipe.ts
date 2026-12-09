import { formatDate } from '@angular/common';
import { Pipe, PipeTransform, inject } from '@angular/core';
import { I18nService } from '../core/i18n.service';

/** Date in the current language: {{ value | dmsDate }} or {{ value | dmsDate: 'medium' }} */
@Pipe({ name: 'dmsDate', pure: false })
export class DmsDatePipe implements PipeTransform {
  private i18n = inject(I18nService);

  transform(value: string | Date | null | undefined, format = 'mediumDate'): string {
    if (!value) return '';
    return formatDate(value, format, this.i18n.locale());
  }
}
