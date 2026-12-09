import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject, input, numberAttribute, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';
import { tr } from '../../../core/i18n.service';
import { Assignment, Device, FREQUENCY_LABELS, MaintenanceReport, Named } from '../../../core/models';
import { Column, DataTable } from '../../../shared/data-table/data-table';
import { DmsDatePipe } from '../../../shared/date.pipe';
import { errorText } from '../../../shared/errors';
import { Icon } from '../../../shared/icon/icon';
import { AssignmentStatusPipe, ConditionPipe, DeviceStatusPipe, ReportStatusPipe } from '../../../shared/labels.pipe';
import { Modal } from '../../../shared/modal/modal';
import { TPipe } from '../../../shared/t.pipe';

interface Can { update: boolean; assign: boolean; report_fault: boolean; manage_lifecycle: boolean; }
interface Recipients {
  users: (Named & { role_label: string })[];
  offices: Named[];
  rooms: (Named & { office_id: number })[];
}

@Component({
  selector: 'app-device-detail',
  imports: [FormsModule, RouterLink, DataTable, Modal, Icon, TPipe, DmsDatePipe, DeviceStatusPipe, ReportStatusPipe, AssignmentStatusPipe, ConditionPipe],
  templateUrl: './device-detail.html',
})
export class DeviceDetail implements OnInit {
  today = new Date().toISOString().slice(0, 10);
  freqLabel = (k: string) => FREQUENCY_LABELS[k] ?? k;
  private api = inject(ApiService);
  private http = inject(HttpClient);
  private me = inject(AuthService).user;

  id = input.required({ transform: numberAttribute });
  device = signal<Device | null>(null);
  can = signal<Can | null>(null);
  pendingId = signal<number | null>(null);
  recipients = signal<Recipients | null>(null);
  panel = signal<'assign' | 'report' | null>(null);
  tab = signal<'moves' | 'faults'>('moves');
  busy = signal(false);
  error = signal('');
  message = signal('');

  targetTypes: { value: 'user' | 'office' | 'room'; label: string }[] = [
    { value: 'user', label: 'A person' }, { value: 'office', label: 'An office' }, { value: 'room', label: 'A room' },
  ];
  assignForm: { target_type: 'user' | 'office' | 'room'; target_id: number | null; note: string } = { target_type: 'user', target_id: null, note: '' };
  reportForm = { title: '', description: '' };
  photo: File | null = null;

  moveCols: Column[] = [
    { key: 'created_at', label: 'Date', sortable: true, value: (a: Assignment) => a.created_at },
    { key: 'by', label: 'Sent by', value: (a: Assignment) => a.assigned_by?.name },
    { key: 'to', label: 'To', value: (a: Assignment) => a.to_user?.name || a.to_room?.name || a.to_office?.name },
    { key: 'status', label: 'Status', sortable: true },
    { key: 'received', label: 'Received', value: (a: Assignment) => a.received_at },
  ];
  faultCols: Column[] = [
    { key: 'created_at', label: 'Date', sortable: true, value: (r: MaintenanceReport) => r.created_at },
    { key: 'title', label: 'Title', sortable: true },
    { key: 'reporter', label: 'Reported by', value: (r: MaintenanceReport) => r.reporter?.name },
    { key: 'status', label: 'Status', sortable: true },
  ];

  ngOnInit(): void { this.load(); }

  load(): void {
    this.api.get<{ device: Device; can: Can; pending_assignment_id: number | null }>(`devices/${this.id()}`).subscribe({
      next: (r) => {
        this.device.set(r.device);
        this.can.set(r.can);
        this.pendingId.set(r.pending_assignment_id);
      },
      error: (e) => this.error.set(errorText(e)),
    });
  }

  openAssign(): void {
    this.panel.set('assign');
    if (!this.recipients()) this.api.get<Recipients>('lookups/recipients').subscribe((x) => this.recipients.set(x));
  }

  options(): { id: number; label: string }[] {
    const r = this.recipients();
    if (!r) return [];
    switch (this.assignForm.target_type) {
      case 'user':
        return r.users
          .filter((u) => u.id !== this.device()?.holder?.id)
          .map((u) => ({ id: u.id, label: u.id === this.me()?.id ? `${u.name} (${tr('me, take back')})` : `${u.name} — ${u.role_label}` }));
      case 'office': return r.offices.map((o) => ({ id: o.id, label: o.name }));
      case 'room': return r.rooms.map((o) => ({ id: o.id, label: o.name }));
    }
  }

  receive(): void {
    this.run(this.api.post(`assignments/${this.pendingId()}/receive`), 'Receipt confirmed. The device is now in your care.');
  }

  assign(): void {
    this.run(this.api.post(`devices/${this.id()}/assign`, this.assignForm), 'Device sent. It will show as in use once the receiver confirms.');
  }

  pickPhoto(ev: Event): void {
    const f = (ev.target as HTMLInputElement).files?.[0] ?? null;
    if (f && (f.size > 5 * 1024 * 1024 || !['image/jpeg', 'image/png'].includes(f.type))) {
      this.error.set(tr('The photo must be a JPG or PNG under 5 MB.'));
      this.photo = null;
      return;
    }
    this.photo = f;
  }

  report(): void {
    const body = new FormData();
    body.append('title', this.reportForm.title);
    body.append('description', this.reportForm.description);
    if (this.photo) body.append('photo', this.photo);
    this.run(this.http.post(`${this.api.base}/devices/${this.id()}/reports`, body), 'Fault reported. The Maintenance Leader has been notified.');
  }

  lifecycle(action: 'return' | 'retire'): void {
    const text = action === 'retire' ? 'Retire this device? It cannot be used again.' : 'Return this device to the store?';
    if (!confirm(tr(text))) return;
    this.run(this.api.post(`devices/${this.id()}/lifecycle`, { action }), action === 'retire' ? 'Device retired.' : 'Device returned to the store.');
  }

  private run(obs: ReturnType<ApiService['post']>, done: string): void {
    this.busy.set(true);
    this.error.set('');
    this.message.set('');
    obs.subscribe({
      next: () => {
        this.message.set(tr(done));
        this.panel.set(null);
        this.busy.set(false);
        this.reportForm = { title: '', description: '' };
        this.assignForm = { target_type: 'user', target_id: null, note: '' };
        this.photo = null;
        this.load();
      },
      error: (e) => { this.error.set(errorText(e)); this.busy.set(false); },
    });
  }
}
