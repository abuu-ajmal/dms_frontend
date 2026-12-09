import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';
import { I18nService, tr } from '../../../core/i18n.service';
import { Device, MAINTENANCE_TYPES, Named, Page } from '../../../core/models';
import { Column, DataTable, TableQuery } from '../../../shared/data-table/data-table';
import { DmsDatePipe } from '../../../shared/date.pipe';
import { errorText, fieldErrors } from '../../../shared/errors';
import { Icon } from '../../../shared/icon/icon';
import { Modal } from '../../../shared/modal/modal';
import { TPipe } from '../../../shared/t.pipe';

type ScheduleStatus = 'planned' | 'in_progress' | 'done' | 'cancelled';
type When = '' | 'today' | 'upcoming' | 'overdue';

const STATUS_LABELS: Record<ScheduleStatus, string> = {
  planned: 'Planned',
  in_progress: 'In progress',
  done: 'Done',
  cancelled: 'Cancelled',
};

interface ScheduleItem {
  id: number;
  device_id: number;
  title: string;
  scheduled_date: string;
  start_time: string | null;
  end_time: string | null;
  assigned_to: number | null;
  remind_days_before: number;
  status: ScheduleStatus;
  notes: string | null;
  completion_notes: string | null;
  completed_at: string | null;
  device?: Pick<Device, 'id' | 'asset_tag' | 'device_code' | 'brand' | 'model'> & { type?: Named; unit?: Named | null };
  technician?: Named | null;
  creator?: Named;
}

interface PlanForm {
  id?: number;
  devices: { id: number; label: string }[];
  title: string;
  scheduled_date: string;
  start_time: string;
  end_time: string;
  assigned_to: number | null;
  remind_days_before: number;
  notes: string;
}

interface Summary { today: number; upcoming: number; overdue: number; }

@Component({
  selector: 'app-schedule',
  imports: [FormsModule, RouterLink, DataTable, Icon, Modal, TPipe, DmsDatePipe],
  templateUrl: './schedule.html',
})
export class Schedule {
  private api = inject(ApiService);
  private i18n = inject(I18nService);
  table = viewChild<DataTable>('table');
  canPlan = inject(AuthService).hasRole('maintenance_leader');

  readonly statuses = Object.entries(STATUS_LABELS) as [ScheduleStatus, string][];
  readonly tasks = [...MAINTENANCE_TYPES, 'Software update', 'Antivirus update', 'Battery check'];
  readonly remindOptions = [1, 2, 3, 5, 7, 14];
  readonly today = this.localToday();

  view = signal<'calendar' | 'list'>((localStorage.getItem('dms.scheduleView') as 'calendar' | 'list') || 'calendar');
  when = signal<When>('');
  /** One day picked from the calendar ("+n more"). */
  day = signal('');
  statusFilter = '';
  summary = signal<Summary | null>(null);
  rows = signal<ScheduleItem[]>([]);
  total = signal(0);
  loading = signal(false);
  monthItems = signal<ScheduleItem[]>([]);
  month = signal(this.today.slice(0, 7)); // YYYY-MM
  selected = signal<ScheduleItem | null>(null);
  completionNotes = '';
  message = signal('');
  error = signal('');
  errs = signal<Record<string, string>>({});
  busy = signal(false);
  form: PlanForm | null = null;
  technicians = signal<Named[]>([]);
  deviceSearch = '';
  found = signal<Device[]>([]);
  private searchTimer: ReturnType<typeof setTimeout> | null = null;
  private lastQuery: TableQuery | null = null;

  columns: Column[] = [
    { key: 'scheduled_date', label: 'Date', sortable: true },
    { key: 'device', label: 'Device' },
    { key: 'title', label: 'Task', sortable: true },
    { key: 'technician', label: 'Technician' },
    { key: 'status', label: 'Status', sortable: true },
    { key: 'actions', label: '', align: 'right', width: '90px' },
  ];

  constructor() {
    this.refresh();
    if (this.canPlan) this.api.get<Named[]>('maintenance-schedules/technicians').subscribe((r) => this.technicians.set(r));
  }

  /* ---------------- calendar ---------------- */
  weekdays = computed(() => {
    this.i18n.lang();
    const fmt = new Intl.DateTimeFormat(this.i18n.locale(), { weekday: 'short' });
    return [0, 1, 2, 3, 4, 5, 6].map((i) => fmt.format(new Date(2024, 0, 1 + i))); // 1 Jan 2024 is a Monday
  });

  /** Very short day names for the calendar on phones. */
  weekdaysShort = computed(() => {
    if (this.i18n.lang() === 'sw') return ['Jtt', 'Jnn', 'Jtn', 'Alh', 'Iju', 'Jmo', 'Jpi'];
    const fmt = new Intl.DateTimeFormat(this.i18n.locale(), { weekday: 'narrow' });
    return [0, 1, 2, 3, 4, 5, 6].map((i) => fmt.format(new Date(2024, 0, 1 + i)));
  });

  monthTitle = computed(() => {
    this.i18n.lang();
    const [y, m] = this.month().split('-').map(Number);
    return new Intl.DateTimeFormat(this.i18n.locale(), { month: 'long', year: 'numeric' }).format(new Date(y, m - 1, 1));
  });

  days = computed(() => {
    const [y, m] = this.month().split('-').map(Number);
    const first = new Date(y, m - 1, 1);
    const start = new Date(y, m - 1, 1 - ((first.getDay() + 6) % 7)); // back to Monday
    const byDate = new Map<string, ScheduleItem[]>();
    for (const s of this.monthItems()) {
      const k = s.scheduled_date.slice(0, 10);
      byDate.set(k, [...(byDate.get(k) ?? []), s]);
    }
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      const date = this.iso(d);
      return { date, num: d.getDate(), inMonth: d.getMonth() === m - 1, items: byDate.get(date) ?? [] };
    });
  });

  moveMonth(n: number): void {
    const [y, m] = this.month().split('-').map(Number);
    this.month.set(this.iso(new Date(y, m - 1 + n, 1)).slice(0, 7));
    this.loadMonth();
  }

  goToday(): void { this.month.set(this.today.slice(0, 7)); this.loadMonth(); }

  /** Show every task of one day in the list. */
  showDay(date: string): void {
    this.day.set(date);
    this.when.set('');
    this.setView('list');
    setTimeout(() => this.table()?.reset());
  }

  resetTable(): void { this.table()?.reset(); }

  clearDay(): void { this.day.set(''); this.table()?.reset(); }

  private loadMonth(): void {
    const d = this.days();
    this.api.get<Page<ScheduleItem>>('maintenance-schedules', {
      from: d[0].date, to: d[d.length - 1].date, per_page: 100, sort: 'scheduled_date', dir: 'asc',
    }).subscribe({ next: (r) => this.monthItems.set(r.data), error: (e) => this.error.set(errorText(e)) });
  }

  /* ---------------- list ---------------- */
  load(q: TableQuery): void {
    this.lastQuery = q;
    this.loading.set(true);
    this.api.get<Page<ScheduleItem>>('maintenance-schedules', {
      page: q.page, per_page: q.perPage, sort: q.sort, dir: q.dir, search: q.search, status: this.statusFilter, when: this.when(),
      from: this.day() || null, to: this.day() || null,
    }).subscribe({
      next: (r) => { this.rows.set(r.data); this.total.set(r.total); this.loading.set(false); },
      error: (e) => { this.error.set(errorText(e)); this.loading.set(false); },
    });
  }

  setView(v: 'calendar' | 'list'): void {
    this.view.set(v);
    localStorage.setItem('dms.scheduleView', v);
    if (v === 'calendar') this.loadMonth();
  }

  pickWhen(w: When): void {
    this.day.set('');
    this.when.set(this.when() === w && this.view() === 'list' ? '' : w);
    if (this.view() !== 'list') this.setView('list');
    setTimeout(() => this.table()?.reset());
  }

  private refresh(): void {
    this.api.get<Summary>('maintenance-schedules/summary').subscribe({ next: (s) => this.summary.set(s), error: () => undefined });
    if (this.view() === 'calendar') this.loadMonth();
    else this.table()?.refresh();
  }

  /* ---------------- helpers ---------------- */
  code(s: ScheduleItem): string { return s.device?.device_code || s.device?.asset_tag || `#${s.device_id}`; }
  label(s: ScheduleItem): string { return tr(STATUS_LABELS[s.status]); }
  statusLabel(s: ScheduleStatus): string { return STATUS_LABELS[s] ?? s; }
  timeRange(s: ScheduleItem): string { return [s.start_time, s.end_time].filter(Boolean).join(' – '); }
  isLate(s: ScheduleItem): boolean {
    return (s.status === 'planned' || s.status === 'in_progress') && s.scheduled_date.slice(0, 10) < this.today;
  }

  /* ---------------- details & actions ---------------- */
  open(s: ScheduleItem): void { this.error.set(''); this.completionNotes = ''; this.selected.set(s); }

  setStatus(s: ScheduleItem, status: ScheduleStatus): void {
    if (status === 'cancelled' && !confirm(tr('Cancel this maintenance task?'))) return;
    this.api.post<ScheduleItem>(`maintenance-schedules/${s.id}/status`, { status, completion_notes: this.completionNotes || null }).subscribe({
      next: () => { this.selected.set(null); this.message.set(tr(STATUS_LABELS[status]) + ' ✓'); this.refresh(); },
      error: (e) => this.error.set(errorText(e)),
    });
  }

  remove(s: ScheduleItem): void {
    if (!confirm(tr('Delete this maintenance plan?'))) return;
    this.api.delete<{ message: string }>(`maintenance-schedules/${s.id}`).subscribe({
      next: (r) => { this.selected.set(null); this.message.set(r.message); this.refresh(); },
      error: (e) => this.error.set(errorText(e)),
    });
  }

  /* ---------------- plan form ---------------- */
  openNew(): void {
    this.resetForm();
    this.form = { devices: [], title: '', scheduled_date: this.today, start_time: '08:00', end_time: '', assigned_to: null, remind_days_before: 3, notes: '' };
  }

  openEdit(s: ScheduleItem): void {
    this.resetForm();
    this.selected.set(null);
    this.form = {
      id: s.id, devices: [{ id: s.device_id, label: this.code(s) }], title: s.title, scheduled_date: s.scheduled_date.slice(0, 10),
      start_time: s.start_time ?? '', end_time: s.end_time ?? '', assigned_to: s.assigned_to, remind_days_before: s.remind_days_before, notes: s.notes ?? '',
    };
  }

  private resetForm(): void {
    this.error.set(''); this.errs.set({}); this.message.set('');
    this.deviceSearch = ''; this.found.set([]);
  }

  searchDevices(q: string): void {
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      const term = q.trim();
      if (term.length < 2) { this.found.set([]); return; }
      this.api.get<Page<Device>>('devices', { search: term, per_page: 10 }).subscribe((r) => this.found.set(r.data));
    }, 300);
  }

  isPicked(id: number): boolean { return !!this.form?.devices.some((d) => d.id === id); }
  addDevice(d: Device): void {
    if (!this.form || this.isPicked(d.id) || this.form.devices.length >= 50) return;
    this.form.devices = [...this.form.devices, { id: d.id, label: d.device_code || d.asset_tag }];
  }
  dropDevice(id: number): void { if (this.form) this.form.devices = this.form.devices.filter((d) => d.id !== id); }

  save(): void {
    const f = this.form;
    if (!f) return;
    const body = {
      title: f.title.trim(), scheduled_date: f.scheduled_date, start_time: f.start_time || null, end_time: f.end_time || null,
      assigned_to: f.assigned_to, remind_days_before: f.remind_days_before, notes: f.notes.trim() || null,
    };
    this.busy.set(true);
    this.error.set(''); this.errs.set({});
    const req = f.id
      ? this.api.put(`maintenance-schedules/${f.id}`, body)
      : this.api.post<{ count: number }>('maintenance-schedules', { ...body, device_ids: f.devices.map((d) => d.id) });
    req.subscribe({
      next: () => {
        this.busy.set(false);
        this.form = null;
        this.message.set(tr('Maintenance plan saved.'));
        this.month.set(f.scheduled_date.slice(0, 7));
        this.refresh();
      },
      error: (e) => { this.busy.set(false); this.error.set(errorText(e)); this.errs.set(fieldErrors(e)); },
    });
  }

  private localToday(): string { return this.iso(new Date()); }
  private iso(d: Date): string {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
}
