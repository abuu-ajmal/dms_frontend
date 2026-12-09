import { Component, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { tr } from '../../core/i18n.service';
import { Named, Page } from '../../core/models';
import { Column, DataTable, TableQuery } from '../../shared/data-table/data-table';
import { DmsDatePipe } from '../../shared/date.pipe';
import { errorText, fieldErrors } from '../../shared/errors';
import { Icon } from '../../shared/icon/icon';
import { Modal } from '../../shared/modal/modal';
import { TPipe } from '../../shared/t.pipe';

export type DocumentStatus = 'received' | 'in_progress' | 'forwarded' | 'closed';

export const DOCUMENT_STATUS_LABELS: Record<DocumentStatus, string> = {
  received: 'Received',
  in_progress: 'In progress',
  forwarded: 'Forwarded',
  closed: 'Closed',
};

interface DocRecord {
  id: number;
  reference_no: string;
  title: string;
  source: string;
  destination: string;
  status: DocumentStatus;
  date_received: string | null;
  notes: string | null;
  has_file: boolean;
  file_name: string | null;
  file_mime: string | null;
  file_size: number | null;
  created_at: string;
  creator?: Named;
  unit?: Named | null;
  can_edit?: boolean;
}

interface DocForm {
  id?: number;
  reference_no: string;
  title: string;
  source: string;
  destination: string;
  status: DocumentStatus;
  date_received: string;
  notes: string;
  file_name?: string | null;
}

const MAX_MB = 12;

@Component({
  selector: 'app-documents',
  imports: [FormsModule, DataTable, Icon, Modal, TPipe, DmsDatePipe],
  templateUrl: './documents.html',
})
export class Documents {
  private api = inject(ApiService);
  table = viewChild.required<DataTable>('table');
  /** Only the Secretary Head registers documents; the Head of Facility reads them. */
  canCreate = inject(AuthService).hasRole('secretary_head');

  readonly maxMb = MAX_MB;
  readonly statuses = Object.entries(DOCUMENT_STATUS_LABELS) as [DocumentStatus, string][];
  readonly today = new Date().toISOString().slice(0, 10);

  rows = signal<DocRecord[]>([]);
  total = signal(0);
  loading = signal(false);
  busy = signal(false);
  error = signal('');
  message = signal('');
  errs = signal<Record<string, string>>({});
  fileName = signal('');
  statusFilter = '';
  form: DocForm | null = null;
  private file: File | null = null;

  columns: Column[] = [
    { key: 'reference_no', label: 'Reference number', sortable: true },
    { key: 'title', label: 'Document title', sortable: true },
    { key: 'source', label: 'From / source', sortable: true },
    { key: 'destination', label: 'Goes to / destination', sortable: true },
    { key: 'status', label: 'Status', sortable: true },
    { key: 'date_received', label: 'Date received', sortable: true },
    { key: 'file', label: 'Document', align: 'center' },
    { key: 'actions', label: '', align: 'right', width: '90px' },
  ];

  statusLabel(s: DocumentStatus): string { return DOCUMENT_STATUS_LABELS[s] ?? s; }

  load(q: TableQuery): void {
    this.loading.set(true);
    this.api.get<Page<DocRecord>>('documents', {
      page: q.page, per_page: q.perPage, sort: q.sort, dir: q.dir, search: q.search, status: this.statusFilter,
    }).subscribe({
      next: (r) => { this.rows.set(r.data); this.total.set(r.total); this.loading.set(false); },
      error: (e) => { this.error.set(errorText(e)); this.loading.set(false); },
    });
  }

  openNew(): void {
    this.reset();
    this.form = { reference_no: '', title: '', source: '', destination: '', status: 'received', date_received: this.today, notes: '' };
    // Suggest the next number (DOC-2026-001); the user may change it.
    this.api.get<{ reference_no: string }>('documents/next-reference').subscribe((r) => {
      if (this.form && !this.form.id && !this.form.reference_no) this.form.reference_no = r.reference_no;
    });
  }

  openEdit(d: DocRecord): void {
    this.reset();
    this.form = {
      id: d.id, reference_no: d.reference_no, title: d.title, source: d.source, destination: d.destination,
      status: d.status, date_received: d.date_received?.slice(0, 10) ?? '', notes: d.notes ?? '', file_name: d.file_name,
    };
  }

  close(): void { this.form = null; this.reset(); }

  private reset(): void {
    this.error.set('');
    this.errs.set({});
    this.message.set('');
    this.file = null;
    this.fileName.set('');
  }

  pick(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const f = input.files?.[0] ?? null;
    this.errs.set({});
    if (f && f.size > MAX_MB * 1024 * 1024) {
      this.errs.set({ file: `${f.name}: > ${MAX_MB} MB` });
      input.value = '';
      return;
    }
    this.file = f;
    this.fileName.set(f?.name ?? '');
  }

  save(): void {
    const f = this.form;
    if (!f) return;
    const body = new FormData();
    for (const k of ['reference_no', 'title', 'source', 'destination', 'status', 'date_received', 'notes'] as const) {
      body.append(k, (f[k] ?? '').toString().trim());
    }
    if (this.file) body.append('file', this.file, this.file.name);

    this.busy.set(true);
    this.error.set('');
    this.errs.set({});
    const req = f.id ? this.api.post<DocRecord>(`documents/${f.id}`, body) : this.api.post<DocRecord>('documents', body);
    req.subscribe({
      next: (d) => {
        this.busy.set(false);
        this.form = null;
        this.reset();
        this.message.set(`${d.reference_no} ✓`);
        this.table().refresh();
      },
      error: (e) => { this.busy.set(false); this.error.set(errorText(e)); this.errs.set(fieldErrors(e)); },
    });
  }

  /** Fetch with the sign-in token, then open from a local blob URL in a new tab. */
  viewFile(d: DocRecord): void {
    const win = window.open('', '_blank');
    this.api.blob(`documents/${d.id}/file`).subscribe({
      next: (b) => {
        const url = URL.createObjectURL(b);
        if (win) win.location.href = url; else window.location.href = url;
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      },
      error: (e) => { win?.close(); this.error.set(errorText(e)); },
    });
  }

  remove(d: DocRecord): void {
    if (!confirm(`${tr('Delete this document record?')}\n\n${d.reference_no} — ${d.title}`)) return;
    this.api.delete<{ message: string }>(`documents/${d.id}`).subscribe({
      next: (r) => { this.message.set(r.message); this.table().refresh(); },
      error: (e) => this.error.set(errorText(e)),
    });
  }
}
