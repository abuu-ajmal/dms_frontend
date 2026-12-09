import { Component, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AppNotification, Page } from '../../core/models';
import { Column, DataTable, TableQuery } from '../../shared/data-table/data-table';
import { DmsDatePipe } from '../../shared/date.pipe';
import { Icon } from '../../shared/icon/icon';
import { TPipe } from '../../shared/t.pipe';

@Component({
  selector: 'app-notifications',
  imports: [DataTable, Icon, TPipe, DmsDatePipe],
  templateUrl: './notifications.html',
})
export class Notifications {
  private api = inject(ApiService);
  private router = inject(Router);
  table = viewChild.required<DataTable>('table');
  rows = signal<AppNotification[]>([]);
  total = signal(0);
  loading = signal(false);

  columns: Column[] = [
    { key: 'message', label: 'Message' },
    { key: 'created_at', label: 'Date', align: 'right', width: '200px' },
  ];

  load(q: TableQuery): void {
    this.loading.set(true);
    this.api.get<Page<AppNotification>>('notifications', { page: q.page, per_page: q.perPage }).subscribe({
      next: (r) => { this.rows.set(r.data); this.total.set(r.total); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  open(n: AppNotification): void {
    this.api.post(`notifications/${n.id}/read`).subscribe();
    // Only follow internal links that start with a single slash.
    const link = n.data.link;
    if (link && /^\/[a-z0-9\-/]*$/i.test(link)) this.router.navigateByUrl(link);
    else this.table().refresh();
  }

  readAll(): void {
    this.api.post('notifications/read-all').subscribe(() => this.table().refresh());
  }
}
