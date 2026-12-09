import { Component, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../core/api.service';
import { MaintenanceReport, Page, REPORT_STATUS_LABELS } from '../../../core/models';
import { Column, DataTable, TableQuery } from '../../../shared/data-table/data-table';
import { DmsDatePipe } from '../../../shared/date.pipe';
import { errorText } from '../../../shared/errors';
import { Icon } from '../../../shared/icon/icon';
import { ReportStatusPipe } from '../../../shared/labels.pipe';
import { TPipe } from '../../../shared/t.pipe';

@Component({
  selector: 'app-report-list',
  imports: [FormsModule, RouterLink, DataTable, Icon, TPipe, DmsDatePipe, ReportStatusPipe],
  templateUrl: './report-list.html',
})
export class ReportList {
  private api = inject(ApiService);
  table = viewChild.required<DataTable>('table');
  statuses = Object.entries(REPORT_STATUS_LABELS);
  status = '';
  rows = signal<MaintenanceReport[]>([]);
  total = signal(0);
  loading = signal(false);
  error = signal('');

  columns: Column[] = [
    { key: 'created_at', label: 'Date', sortable: true },
    { key: 'title', label: 'Title', sortable: true },
    { key: 'device', label: 'Device' },
    { key: 'reporter', label: 'Reported by' },
    { key: 'assignee', label: 'Handled by' },
    { key: 'status', label: 'Status', sortable: true },
  ];

  load(q: TableQuery): void {
    this.loading.set(true);
    this.api.get<Page<MaintenanceReport>>('reports', {
      page: q.page, per_page: q.perPage, sort: q.sort, dir: q.dir, search: q.search, status: this.status,
    }).subscribe({
      next: (r) => { this.rows.set(r.data); this.total.set(r.total); this.loading.set(false); },
      error: (e) => { this.error.set(errorText(e)); this.loading.set(false); },
    });
  }
}
