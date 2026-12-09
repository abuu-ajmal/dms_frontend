import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/api.service';
import { tr } from '../../../core/i18n.service';
import { LookupsService } from '../../../core/lookups.service';
import { Page, Role, User } from '../../../core/models';
import { Column, DataTable, TableQuery } from '../../../shared/data-table/data-table';
import { DmsDatePipe } from '../../../shared/date.pipe';
import { errorText, fieldErrors } from '../../../shared/errors';
import { Icon } from '../../../shared/icon/icon';
import { Modal } from '../../../shared/modal/modal';
import { TPipe } from '../../../shared/t.pipe';

interface UserForm {
  id?: number; name: string; email: string; phone: string; role: Role;
  unit_id: number | null; office_id: number | null; room_id: number | null;
  is_active: boolean; password: string;
}

@Component({
  selector: 'app-users',
  imports: [FormsModule, DataTable, Modal, Icon, TPipe, DmsDatePipe],
  templateUrl: './users.html',
})
export class Users {
  private api = inject(ApiService);
  lookups = inject(LookupsService);
  table = viewChild.required<DataTable>('table');

  rows = signal<User[]>([]);
  total = signal(0);
  loading = signal(false);
  busy = signal(false);
  error = signal('');
  errs = signal<Record<string, string>>({});
  message = signal('');
  resetFor = signal<User | null>(null);
  resetPw = '';
  roleFilter = '';
  form: UserForm | null = null;

  columns: Column[] = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'role', label: 'Role', sortable: true },
    { key: 'unit', label: 'Facility / hospital' },
    { key: 'is_active', label: 'Status' },
    { key: 'last_login_at', label: 'Last sign-in', sortable: true },
    { key: 'actions', label: '', align: 'right', width: '100px' },
  ];

  private offices = computed(() => this.lookups.data()?.offices ?? []);
  private rooms = computed(() => this.lookups.data()?.rooms ?? []);

  constructor() {
    this.lookups.load(true);
  }

  officesFor(unitId: number | null) { return this.offices().filter((o) => o.unit_id === unitId); }
  roomsFor(officeId: number | null) { return this.rooms().filter((r) => r.office_id === officeId); }

  load(q: TableQuery): void {
    this.loading.set(true);
    this.api.get<Page<User>>('admin/users', {
      page: q.page, per_page: q.perPage, sort: q.sort, dir: q.dir, search: q.search, role: this.roleFilter,
    }).subscribe({
      next: (r) => { this.rows.set(r.data); this.total.set(r.total); this.loading.set(false); },
      error: (e) => { this.error.set(errorText(e)); this.loading.set(false); },
    });
  }

  edit(u?: User): void {
    this.message.set('');
    this.error.set('');
    this.errs.set({});
    this.form = u
      ? { id: u.id, name: u.name, email: u.email, phone: u.phone ?? '', role: u.role, unit_id: u.unit_id,
          office_id: u.office_id, room_id: u.room_id, is_active: u.is_active, password: '' }
      : { name: '', email: '', phone: '', role: 'holder', unit_id: null, office_id: null, room_id: null, is_active: true, password: '' };
  }

  save(): void {
    if (!this.form) return;
    const { id, password, ...rest } = this.form;
    const req = id ? this.api.put(`admin/users/${id}`, rest) : this.api.post('admin/users', { ...rest, password });
    this.busy.set(true);
    this.error.set('');
    req.subscribe({
      next: () => { this.form = null; this.busy.set(false); this.message.set(tr('User saved.')); this.table().refresh(); },
      error: (e) => { this.error.set(errorText(e)); this.errs.set(fieldErrors(e)); this.busy.set(false); },
    });
  }

  openReset(u: User): void {
    this.error.set('');
    this.resetPw = '';
    this.resetFor.set(u);
  }

  resetPassword(u: User): void {
    this.busy.set(true);
    this.api.post<{ message: string }>(`admin/users/${u.id}/reset-password`, { password: this.resetPw }).subscribe({
      next: (r) => { this.message.set(r.message); this.resetFor.set(null); this.resetPw = ''; this.busy.set(false); },
      error: (e) => { this.error.set(errorText(e)); this.busy.set(false); },
    });
  }
}
