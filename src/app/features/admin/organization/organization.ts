import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/api.service';
import { tr } from '../../../core/i18n.service';
import { LookupsService } from '../../../core/lookups.service';
import { Column, DataTable } from '../../../shared/data-table/data-table';
import { errorText } from '../../../shared/errors';
import { Icon } from '../../../shared/icon/icon';
import { Modal } from '../../../shared/modal/modal';
import { TPipe } from '../../../shared/t.pipe';

type Kind = 'units' | 'offices' | 'rooms' | 'device-types';
interface Row { id: number; name: string; name_sw?: string; name_en?: string | null; code?: string | null; unit_id?: number; office_id?: number; }

@Component({
  selector: 'app-organization',
  imports: [FormsModule, DataTable, Modal, Icon, TPipe],
  templateUrl: './organization.html',
})
export class Organization {
  private api = inject(ApiService);
  lookups = inject(LookupsService);

  tabs: { kind: Kind; label: string; icon: string }[] = [
    { kind: 'units', label: 'Facilities / hospitals', icon: 'building' },
    { kind: 'offices', label: 'Offices', icon: 'layers' },
    { kind: 'rooms', label: 'Rooms', icon: 'inbox' },
    { kind: 'device-types', label: 'Device types', icon: 'devices' },
  ];
  kind = signal<Kind>('units');
  formOpen = signal(false);
  busy = signal(false);
  error = signal('');
  editing: Row | null = null;
  model: Partial<Row> = {};

  addLabel = computed(() => ({
    units: 'Add facility / hospital', offices: 'Add office', rooms: 'Add room', 'device-types': 'Add device type',
  })[this.kind()]);

  columns = computed<Column[]>(() => {
    const actions: Column = { key: 'actions', label: '', align: 'right', width: '100px' };
    switch (this.kind()) {
      case 'units': return [{ key: 'name', label: 'Name', sortable: true }, { key: 'code', label: 'Short code', sortable: true }, actions];
      case 'offices': return [{ key: 'name', label: 'Name', sortable: true }, { key: 'unit', label: 'Facility / hospital', sortable: true, value: (r: Row) => this.unitName(r.unit_id) }, actions];
      case 'rooms': return [{ key: 'name', label: 'Name', sortable: true }, { key: 'office', label: 'Office', sortable: true, value: (r: Row) => this.officeName(r.office_id) }, actions];
      default: return [{ key: 'name', label: 'Name', sortable: true }, actions];
    }
  });

  constructor() { this.lookups.load(true); }

  rowsFor(kind: Kind): Row[] {
    const d = this.lookups.data();
    if (!d) return [];
    return ({ units: d.units, offices: d.offices, rooms: d.rooms, 'device-types': d.device_types } as Record<Kind, Row[]>)[kind];
  }

  unitName(id?: number) { return this.lookups.data()?.units.find((u) => u.id === id)?.name ?? ''; }
  officeName(id?: number) { return this.lookups.data()?.offices.find((o) => o.id === id)?.name ?? ''; }

  openForm(r?: Row): void {
    this.error.set('');
    this.editing = r ?? null;
    // Device types are edited with the stored Kiswahili name, whatever the screen language.
    this.model = r ? { ...r, name: r.name_sw ?? r.name } : {};
    this.formOpen.set(true);
  }

  save(): void {
    const body: Record<string, unknown> = { name: this.model.name };
    if (this.kind() === 'units') body['code'] = this.model.code || null;
    if (this.kind() === 'offices') body['unit_id'] = this.model.unit_id;
    if (this.kind() === 'rooms') body['office_id'] = this.model.office_id;
    if (this.kind() === 'device-types') body['name_en'] = this.model.name_en?.trim() || null;
    const req = this.editing ? this.api.put(`admin/${this.kind()}/${this.editing.id}`, body) : this.api.post(`admin/${this.kind()}`, body);
    this.busy.set(true);
    req.subscribe({
      next: () => { this.formOpen.set(false); this.busy.set(false); this.lookups.load(true); },
      error: (e) => { this.error.set(errorText(e)); this.busy.set(false); },
    });
  }

  remove(r: Row): void {
    if (!confirm(tr('Delete ":name"?', { name: r.name }))) return;
    this.error.set('');
    this.api.delete(`admin/${this.kind()}/${r.id}`).subscribe({
      next: () => this.lookups.load(true),
      error: (e) => this.error.set(errorText(e)),
    });
  }
}
