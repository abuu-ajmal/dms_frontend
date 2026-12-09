import { Component, inject, signal } from '@angular/core';
import { ApiService } from '../../../core/api.service';
import { tr } from '../../../core/i18n.service';
import { Assignment } from '../../../core/models';
import { Column, DataTable } from '../../../shared/data-table/data-table';
import { DmsDatePipe } from '../../../shared/date.pipe';
import { errorText } from '../../../shared/errors';
import { Icon } from '../../../shared/icon/icon';
import { TPipe } from '../../../shared/t.pipe';

@Component({
  selector: 'app-incoming',
  imports: [DataTable, Icon, TPipe, DmsDatePipe],
  templateUrl: './incoming.html',
})
export class Incoming {
  private api = inject(ApiService);
  items = signal<Assignment[]>([]);
  loading = signal(true);
  busy = signal(false);
  error = signal('');
  message = signal('');

  columns: Column[] = [
    { key: 'created_at', label: 'Sent', sortable: true },
    { key: 'device', label: 'Device', sortable: true, value: (a: Assignment) => a.device?.asset_tag },
    { key: 'from', label: 'From', sortable: true, value: (a: Assignment) => a.assigned_by?.name },
    { key: 'to', label: 'To', value: (a: Assignment) => a.to_user?.name || a.to_room?.name || a.to_office?.name },
    { key: 'note', label: 'Note' },
    { key: 'actions', label: '', align: 'right' },
  ];

  constructor() { this.load(); }

  load(): void {
    this.loading.set(true);
    this.api.get<{ data: Assignment[] }>('assignments/incoming').subscribe({
      next: (r) => { this.items.set(r.data); this.loading.set(false); },
      error: (e) => { this.error.set(errorText(e)); this.loading.set(false); },
    });
  }

  receive(a: Assignment): void {
    this.busy.set(true);
    this.api.post(`assignments/${a.id}/receive`).subscribe({
      next: () => { this.message.set(tr('Receipt of :tag confirmed.', { tag: a.device?.asset_tag })); this.busy.set(false); this.load(); },
      error: (e) => { this.error.set(errorText(e)); this.busy.set(false); },
    });
  }
}
