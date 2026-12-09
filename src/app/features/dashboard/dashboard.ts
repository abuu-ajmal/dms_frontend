import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { I18nService } from '../../core/i18n.service';
import { CONDITION_LABELS, DEVICE_STATUS_LABELS, REPORT_STATUS_LABELS } from '../../core/models';
import { ChartItem, ColumnChart, DonutChart, HBarChart, LineChart, LineSeries, SERIES } from '../../shared/charts';
import { Icon } from '../../shared/icon/icon';
import { DmsDatePipe } from '../../shared/date.pipe';
import { TPipe } from '../../shared/t.pipe';

interface Summary {
  total_devices: number;
  in_use_rate: number;
  under_maintenance: number;
  open_reports: number;
  resolved_reports: number;
  avg_repair_days: number | null;
  handovers_30d: number;
  pending_incoming: number;
  by_status: Record<string, number>;
  by_condition: Record<string, number>;
  by_type: Record<string, number>;
  by_unit: Record<string, number> | null;
  by_age: Record<string, number>;
  reports_by_status: Record<string, number>;
  faults_by_type: Record<string, number>;
  trend: { months: string[]; registered: number[]; handovers: number[]; faults: number[] };
  schedule: ScheduleBlock | null;
}

interface ScheduleBlock {
  today: number;
  upcoming: number;
  overdue: number;
  by_status: Record<string, number>;
  done_per_month: number[];
  next: {
    id: number; title: string; scheduled_date: string; start_time: string | null; end_time: string | null; status: string;
    device?: { id: number; asset_tag: string; device_code: string | null; brand: string; model: string };
    technician?: { id: number; name: string } | null;
  }[];
}

const SCHEDULE_ORDER: [string, string][] = [['planned', 'Planned'], ['in_progress', 'In progress'], ['done', 'Done'], ['cancelled', 'Cancelled']];

/** Fixed order = fixed colour for each status, whatever the counts. */
const STATUS_ORDER = ['registered', 'assigned', 'in_use', 'under_maintenance', 'returned', 'retired'];
const REPORT_ORDER = ['open', 'in_progress', 'resolved', 'not_repairable'];
const CONDITION_ORDER = ['new', 'good', 'fair', 'poor'];
const AGE_ORDER: [string, string][] = [['lt1', 'Under 1 year'], ['1to3', '1–3 years'], ['3to5', '3–5 years'], ['gt5', 'Over 5 years'], ['unknown', 'Date not known']];

@Component({
  selector: 'app-dashboard',
  imports: [NgTemplateOutlet, RouterLink, Icon, TPipe, DmsDatePipe, LineChart, DonutChart, HBarChart, ColumnChart],
  templateUrl: './dashboard.html',
})
export class Dashboard {
  auth = inject(AuthService);
  private api = inject(ApiService);
  private i18n = inject(I18nService);

  readonly periods = [6, 12, 24];
  readonly series = SERIES;
  data = signal<Summary | null>(null);
  months = signal(12);
  tables = signal<Set<string>>(new Set());

  constructor() {
    this.load(12);
  }

  load(m: number): void {
    this.months.set(m);
    this.api.get<Summary>('dashboard', { months: m }).subscribe((d) => this.data.set(d));
  }

  isTable(id: string): boolean { return this.tables().has(id); }
  flip(id: string): void {
    const s = new Set(this.tables());
    if (s.has(id)) s.delete(id); else s.add(id);
    this.tables.set(s);
  }

  monthLabels = computed(() => {
    const fmt = new Intl.DateTimeFormat(this.i18n.locale(), { month: 'short', year: '2-digit' });
    return (this.data()?.trend.months ?? []).map((k) => fmt.format(new Date(`${k}-01T00:00:00`)));
  });

  trend = computed<LineSeries[]>(() => {
    const t = this.data()?.trend;
    if (!t) return [];
    const tr = (k: string) => this.i18n.t(k);
    return [
      { name: tr('Devices received'), color: SERIES[0], values: t.registered },
      { name: tr('Hand-overs'), color: SERIES[1], values: t.handovers },
      { name: tr('Fault reports'), color: SERIES[2], values: t.faults },
      ...(this.data()?.schedule ? [{ name: tr('Maintenance done'), color: SERIES[3], values: this.data()!.schedule!.done_per_month }] : []),
    ];
  });

  statusItems = computed<ChartItem[]>(() => {
    const s = this.data()?.by_status ?? {};
    return STATUS_ORDER.map((k, i) => ({
      label: this.i18n.t(DEVICE_STATUS_LABELS[k as keyof typeof DEVICE_STATUS_LABELS] ?? k), value: s[k] ?? 0, color: SERIES[i],
    })).filter((x) => x.value > 0);
  });

  scheduleItems = computed<ChartItem[]>(() => {
    const s = this.data()?.schedule?.by_status ?? {};
    return SCHEDULE_ORDER.map(([k, l], i) => ({ label: this.i18n.t(l), value: s[k] ?? 0, color: [SERIES[0], SERIES[3], SERIES[5], '#9aa8b6'][i] }))
      .filter((x) => x.value > 0);
  });

  private readonly todayIso = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();

  isLate(n: { scheduled_date: string }): boolean { return n.scheduled_date.slice(0, 10) < this.todayIso; }

  scheduleLabel(s: string): string { return SCHEDULE_ORDER.find(([k]) => k === s)?.[1] ?? s; }

  /** "Today", "Tomorrow", "In 3 days", "2 days late". */
  relDay(date: string): string {
    const days = Math.round((new Date(date.slice(0, 10) + 'T00:00:00').getTime() - new Date(this.todayIso + 'T00:00:00').getTime()) / 86_400_000);
    if (days === 0) return this.i18n.t('Today');
    if (days === 1) return this.i18n.t('Tomorrow');
    if (days > 1) return this.i18n.t('In :n days', { n: days });
    return this.i18n.t(':n days late', { n: -days });
  }

  typeItems = computed(() => this.items(this.data()?.by_type));
  faultTypeItems = computed(() => this.items(this.data()?.faults_by_type));
  unitItems = computed(() => this.items(this.data()?.by_unit ?? undefined)
    .map((x) => (x.label === 'Not assigned' ? { ...x, label: this.i18n.t('Not assigned') } : x)));

  reportItems = computed(() => this.ordered(this.data()?.reports_by_status, REPORT_ORDER,
    (k) => REPORT_STATUS_LABELS[k as keyof typeof REPORT_STATUS_LABELS] ?? k));
  conditionItems = computed(() => this.ordered(this.data()?.by_condition, CONDITION_ORDER,
    (k) => CONDITION_LABELS[k as keyof typeof CONDITION_LABELS] ?? k));
  ageItems = computed(() => {
    const a = this.data()?.by_age ?? {};
    return AGE_ORDER.filter(([k]) => k !== 'unknown' || (a[k] ?? 0) > 0).map(([k, l]) => ({ label: this.i18n.t(l), value: a[k] ?? 0 }));
  });

  private items(rec?: Record<string, number>): ChartItem[] {
    return Object.entries(rec ?? {}).map(([label, value]) => ({ label, value }));
  }
  private ordered(rec: Record<string, number> | undefined, order: string[], label: (k: string) => string): ChartItem[] {
    return order.map((k) => ({ label: this.i18n.t(label(k)), value: rec?.[k] ?? 0 }));
  }
}
