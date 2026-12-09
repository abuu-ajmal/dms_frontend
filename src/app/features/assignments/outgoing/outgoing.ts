import { Component, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../core/api.service';
import { tr } from '../../../core/i18n.service';
import { Assignment, Page } from '../../../core/models';
import { Column, DataTable, TableQuery } from '../../../shared/data-table/data-table';
import { DmsDatePipe } from '../../../shared/date.pipe';
import { errorText } from '../../../shared/errors';
import { Icon } from '../../../shared/icon/icon';
import { AssignmentStatusPipe } from '../../../shared/labels.pipe';
import { TPipe } from '../../../shared/t.pipe';

@Component({
  selector: 'app-outgoing',
  imports: [RouterLink, DataTable, Icon, TPipe, DmsDatePipe, AssignmentStatusPipe],
  templateUrl: './outgoing.html',
})
export class Outgoing {
  private api = inject(ApiService);
  table = viewChild.required<DataTable>('table');
  rows = signal<Assignment[]>([]);
  total = signal(0);
  loading = signal(false);
  error = signal('');

  columns: Column[] = [
    { key: 'created_at', label: 'Sent', sortable: true },
    { key: 'device', label: 'Device' },
    { key: 'to', label: 'To' },
    { key: 'status', label: 'Status', sortable: true },
    { key: 'actions', label: '', align: 'right' },
  ];

  load(q: TableQuery): void {
    this.loading.set(true);
    this.api.get<Page<Assignment>>('assignments/outgoing', { page: q.page, per_page: q.perPage, sort: q.sort, dir: q.dir, search: q.search }).subscribe({
      next: (r) => { this.rows.set(r.data); this.total.set(r.total); this.loading.set(false); },
      error: (e) => { this.error.set(errorText(e)); this.loading.set(false); },
    });
  }

  cancel(a: Assignment): void {
    if (!confirm(tr('Cancel this hand-over?'))) return;
    this.api.post(`assignments/${a.id}/cancel`).subscribe({
      next: () => this.table().refresh(),
      error: (e) => this.error.set(errorText(e)),
    });
  }
}
