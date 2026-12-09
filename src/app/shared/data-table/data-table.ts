import { NgTemplateOutlet } from '@angular/common';
import {
  Component, OnDestroy, OnInit, TemplateRef, computed, contentChild, input, output, signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Icon } from '../icon/icon';
import { TPipe } from '../t.pipe';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = any;

export interface Column {
  key: string;
  /** English label; translated by the t pipe. */
  label: string;
  sortable?: boolean;
  align?: 'left' | 'right' | 'center';
  width?: string;
  /** Value used for sorting and searching in client mode (default: row[key]). */
  value?: (row: Row) => string | number | null | undefined;
}

export interface TableQuery {
  page: number;
  perPage: number;
  sort: string;
  dir: 'asc' | 'desc';
  search: string;
}

/**
 * Datatable with search, sortable columns, page size and page numbers.
 *  - mode "server": emits (query) and shows the rows/total it is given.
 *  - mode "client": sorts, searches and pages the given rows itself.
 * Cells: <ng-template #cell let-row let-col="col">…</ng-template>
 */
@Component({
  selector: 'app-data-table',
  imports: [NgTemplateOutlet, FormsModule, Icon, TPipe],
  templateUrl: './data-table.html',
})
export class DataTable implements OnInit, OnDestroy {
  columns = input.required<Column[]>();
  rows = input<Row[]>([]);
  total = input<number>(0);
  mode = input<'server' | 'client'>('server');
  loading = input(false);
  searchable = input(true);
  searchPlaceholder = input('');
  emptyText = input('');
  initialSort = input('');
  initialDir = input<'asc' | 'desc'>('desc');
  initialPerPage = input(10);

  query = output<TableQuery>();
  cell = contentChild<TemplateRef<unknown>>('cell');

  readonly pageSizes = [10, 25, 50, 100];
  page = signal(1);
  perPage = signal(10);
  sort = signal('');
  dir = signal<'asc' | 'desc'>('desc');
  search = signal('');
  private timer: ReturnType<typeof setTimeout> | null = null;

  /** Rows after client-side search/sort (client mode only). */
  private filtered = computed(() => {
    const rows = this.rows();
    if (this.mode() === 'server') return rows;
    const term = this.search().trim().toLowerCase();
    let out = term
      ? rows.filter((r) => this.columns().some((c) => String(this.valueOf(r, c) ?? '').toLowerCase().includes(term)))
      : [...rows];
    const col = this.columns().find((c) => c.key === this.sort());
    if (col) {
      const sign = this.dir() === 'asc' ? 1 : -1;
      out = out.sort((a, b) => {
        const x = this.valueOf(a, col) ?? '';
        const y = this.valueOf(b, col) ?? '';
        return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))) * sign;
      });
    }
    return out;
  });

  count = computed(() => (this.mode() === 'server' ? this.total() : this.filtered().length));
  lastPage = computed(() => Math.max(1, Math.ceil(this.count() / this.perPage())));
  from = computed(() => (this.count() === 0 ? 0 : (this.page() - 1) * this.perPage() + 1));
  to = computed(() => Math.min(this.count(), this.page() * this.perPage()));
  view = computed(() => {
    if (this.mode() === 'server') return this.rows();
    const start = (this.page() - 1) * this.perPage();
    return this.filtered().slice(start, start + this.perPage());
  });

  /** Page numbers with gaps (0 = "…"). */
  pages = computed(() => {
    const last = this.lastPage();
    const cur = this.page();
    const set = new Set([1, last, cur - 1, cur, cur + 1].filter((p) => p >= 1 && p <= last));
    const sorted = [...set].sort((a, b) => a - b);
    const out: number[] = [];
    sorted.forEach((p, i) => {
      if (i > 0 && p - sorted[i - 1] > 1) out.push(0);
      out.push(p);
    });
    return out;
  });

  ngOnInit(): void {
    this.sort.set(this.initialSort());
    this.dir.set(this.initialDir());
    this.perPage.set(this.initialPerPage());
    this.emit();
  }

  ngOnDestroy(): void {
    if (this.timer) clearTimeout(this.timer);
  }

  /** Reload the current page (server mode), e.g. after an action. */
  refresh(): void {
    this.emit();
  }

  /** Go back to page 1 and reload, e.g. after a filter change. */
  reset(): void {
    this.page.set(1);
    this.emit();
  }

  onSearch(value: string): void {
    this.search.set(value);
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.reset(), this.mode() === 'server' ? 350 : 0);
  }

  setPerPage(n: number): void {
    this.perPage.set(n);
    this.reset();
  }

  sortBy(c: Column): void {
    if (!c.sortable) return;
    if (this.sort() === c.key) this.dir.set(this.dir() === 'asc' ? 'desc' : 'asc');
    else { this.sort.set(c.key); this.dir.set('asc'); }
    this.reset();
  }

  goTo(p: number): void {
    this.page.set(Math.min(Math.max(1, p), this.lastPage()));
    this.emit();
  }

  ariaSort(c: Column): string | null {
    if (!c.sortable) return null;
    return this.sort() !== c.key ? 'none' : this.dir() === 'asc' ? 'ascending' : 'descending';
  }

  valueOf(row: Row, c: Column): string | number | null | undefined {
    return c.value ? c.value(row) : row?.[c.key];
  }

  trackId(row: Row, i: number): unknown {
    return row?.id ?? i;
  }

  private emit(): void {
    if (this.mode() === 'server') {
      this.query.emit({ page: this.page(), perPage: this.perPage(), sort: this.sort(), dir: this.dir(), search: this.search() });
    }
  }
}
