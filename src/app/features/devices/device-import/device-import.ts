import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../core/api.service';
import { tr } from '../../../core/i18n.service';
import { errorText } from '../../../shared/errors';
import { Icon } from '../../../shared/icon/icon';
import { TPipe } from '../../../shared/t.pipe';

@Component({
  selector: 'app-device-import',
  imports: [RouterLink, Icon, TPipe],
  templateUrl: './device-import.html',
})
export class DeviceImport {
  private http = inject(HttpClient);
  private api = inject(ApiService);

  file: File | null = null;
  fileName = signal('');
  busy = signal(false);
  message = signal('');
  error = signal('');
  rowErrors = signal<string[]>([]);

  pick(ev: Event): void {
    const f = (ev.target as HTMLInputElement).files?.[0] ?? null;
    this.error.set('');
    if (f && f.size > 2 * 1024 * 1024) {
      this.error.set(tr('The file is larger than 2 MB.'));
      this.file = null;
      this.fileName.set('');
      return;
    }
    this.file = f;
    this.fileName.set(f?.name ?? '');
  }

  upload(): void {
    if (!this.file) return;
    const body = new FormData();
    body.append('file', this.file);
    this.busy.set(true);
    this.message.set('');
    this.error.set('');
    this.rowErrors.set([]);
    this.http.post<{ message: string }>(`${this.api.base}/devices/import`, body).subscribe({
      next: (r) => { this.message.set(r.message); this.busy.set(false); },
      error: (e: HttpErrorResponse) => {
        this.error.set(e.error?.message ?? errorText(e));
        const errs = (e.error?.errors ?? {}) as Record<string, string[]>;
        this.rowErrors.set(Object.entries(errs).map(([k, v]) => `${k.replace('line_', tr('Line') + ' ')}: ${v.join(' ')}`));
        this.busy.set(false);
      },
    });
  }
}
