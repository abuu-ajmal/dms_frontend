import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../core/api.service';
import { Device, Page } from '../../../core/models';
import { Barcode, QrCode } from '../../../shared/codes';
import { errorText } from '../../../shared/errors';
import { Icon } from '../../../shared/icon/icon';
import { TPipe } from '../../../shared/t.pipe';

/** Printable device labels: a QR code (opens the device in DMS) and a Code 128 barcode (for USB scanners). */
@Component({
  selector: 'app-device-labels',
  imports: [RouterLink, Icon, TPipe, QrCode, Barcode],
  templateUrl: './labels.html',
})
export class DeviceLabels {
  private api = inject(ApiService);
  /** Comma-separated device ids from the query string. */
  ids = input('');
  devices = signal<Device[]>([]);
  loading = signal(true);
  error = signal('');
  size = signal<'large' | 'small'>('large');
  /** QR links use the address in the browser; localhost only works on this computer. */
  readonly isLocal = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(location.hostname);
  readonly lanHint = `http://192.168.x.x:${location.port || '80'}`;

  private idList = computed(() =>
    [...new Set(this.ids().split(',').map((x) => Number(x)).filter((n) => Number.isInteger(n) && n > 0))].slice(0, 100));

  ngOnInit(): void {
    const ids = this.idList();
    if (!ids.length) { this.loading.set(false); return; }
    this.api.get<Page<Device>>('devices', { ids, per_page: 100, sort: 'asset_tag', dir: 'asc' }).subscribe({
      next: (r) => { this.devices.set(r.data); this.loading.set(false); },
      error: (e) => { this.error.set(errorText(e)); this.loading.set(false); },
    });
  }

  code(d: Device): string { return d.device_code || d.asset_tag; }

  /** The QR code holds a link to the scan page of this system; it opens the device after sign-in. */
  link(d: Device): string { return `${location.origin}/scan/${encodeURIComponent(this.code(d))}`; }

  print(): void { window.print(); }
}
