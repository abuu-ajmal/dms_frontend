import { JsonPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ApiService } from '../../../core/api.service';
import { Named, Page } from '../../../core/models';
import { Column, DataTable, TableQuery } from '../../../shared/data-table/data-table';
import { DmsDatePipe } from '../../../shared/date.pipe';
import { errorText } from '../../../shared/errors';
import { Icon } from '../../../shared/icon/icon';
import { TPipe } from '../../../shared/t.pipe';

interface AuditRow {
  id: number; action: string; entity_type: string | null; entity_id: number | null;
  meta: unknown; ip_address: string | null; created_at: string; user: Named | null;
}

@Component({
  selector: 'app-audit-log',
  imports: [JsonPipe, DataTable, Icon, TPipe, DmsDatePipe],
  templateUrl: './audit-log.html',
})
export class AuditLog {
  private api = inject(ApiService);
  rows = signal<AuditRow[]>([]);
  total = signal(0);
  loading = signal(false);
  error = signal('');

  columns: Column[] = [
    { key: 'created_at', label: 'Time', sortable: true },
    { key: 'user', label: 'User' },
    { key: 'action', label: 'Action', sortable: true },
    { key: 'item', label: 'Item' },
    { key: 'meta', label: 'Details' },
    { key: 'ip', label: 'IP' },
  ];

  load(q: TableQuery): void {
    this.loading.set(true);
    this.api.get<Page<AuditRow>>('admin/audit-logs', { page: q.page, per_page: q.perPage, sort: q.sort, dir: q.dir, search: q.search }).subscribe({
      next: (r) => { this.rows.set(r.data); this.total.set(r.total); this.loading.set(false); },
      error: (e) => { this.error.set(errorText(e)); this.loading.set(false); },
    });
  }
}
