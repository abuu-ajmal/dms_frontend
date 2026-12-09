import { Component, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';
import { LookupsService } from '../../../core/lookups.service';
import { DEVICE_STATUS_LABELS, Device, Page } from '../../../core/models';
import { Column, DataTable, TableQuery } from '../../../shared/data-table/data-table';
import { errorText } from '../../../shared/errors';
import { Icon } from '../../../shared/icon/icon';
import { DeviceStatusPipe } from '../../../shared/labels.pipe';
import { DmsDatePipe } from '../../../shared/date.pipe';
import { TPipe } from '../../../shared/t.pipe';

@Component({
  selector: 'app-device-list',
  imports: [FormsModule, RouterLink, DataTable, Icon, DeviceStatusPipe, TPipe, DmsDatePipe],
  templateUrl: './device-list.html',
})
export class DeviceList {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  lookups = inject(LookupsService);
  table = viewChild.required<DataTable>('table');

  canManage = this.auth.hasRole('admin', 'maintenance_leader');
  isDicto = this.auth.hasRole('dicto');
  statuses = Object.entries(DEVICE_STATUS_LABELS);
  status = inject(ActivatedRoute).snapshot.queryParamMap.get('status') ?? '';
  typeId = '';
  private router = inject(Router);
  /** Devices ticked for label printing (kept across pages; at most 100). */
  selected = signal<Set<number>>(new Set());
  emptySet = () => new Set<number>();

  toggle(id: number): void {
    const s = new Set(this.selected());
    if (s.has(id)) s.delete(id); else if (s.size < 100) s.add(id);
    this.selected.set(s);
  }
  selectPage(): void {
    const s = new Set(this.selected());
    for (const d of this.rows()) if (s.size < 100) s.add(d.id);
    this.selected.set(s);
  }
  printLabels(): void {
    this.router.navigate(['/devices/labels'], { queryParams: { ids: [...this.selected()].join(',') } });
  }
  today = new Date().toISOString().slice(0, 10);

  // Related fields share a cell so the table fits the screen without sideways scrolling.
  columns: Column[] = [
    { key: 'select', label: '', width: '36px', align: 'center' },
    { key: 'device_code', label: 'Device ID / Asset ID', sortable: true },
    { key: 'brand', label: 'Device name / type', sortable: true },
    { key: 'serial_no', label: 'Serial number', sortable: true },
    { key: 'location', label: 'Responsible officer / location' },
    { key: 'status', label: 'Status', sortable: true },
    { key: 'start_date', label: 'Start date / life time', sortable: true },
    { key: 'fault', label: 'Fault reported', align: 'center' },
    { key: 'next_service_date', label: 'Next service date', sortable: true },
  ];

  rows = signal<Device[]>([]);
  total = signal(0);
  loading = signal(false);
  error = signal('');
  private last: TableQuery | null = null;

  constructor() {
    this.lookups.load();
  }

  load(q: TableQuery): void {
    this.last = q;
    this.loading.set(true);
    this.api.get<Page<Device>>('devices', {
      page: q.page, per_page: q.perPage, sort: q.sort, dir: q.dir, search: q.search,
      status: this.status, device_type_id: this.typeId,
    }).subscribe({
      next: (r) => { this.rows.set(r.data); this.total.set(r.total); this.loading.set(false); },
      error: (e) => { this.error.set(errorText(e)); this.loading.set(false); },
    });
  }

  export(): void {
    this.api.blob('devices/export', { status: this.status, device_type_id: this.typeId, search: this.last?.search }).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `devices-${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
      },
      error: (e) => this.error.set(errorText(e)),
    });
  }
}
