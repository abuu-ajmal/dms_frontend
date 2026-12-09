import { Component, OnInit, inject, input, numberAttribute, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../../core/api.service';
import { LookupsService } from '../../../core/lookups.service';
import { Device, FREQUENCY_LABELS, MAINTENANCE_TYPES } from '../../../core/models';
import { errorText, fieldErrors } from '../../../shared/errors';
import { Icon } from '../../../shared/icon/icon';
import { TPipe } from '../../../shared/t.pipe';

@Component({
  selector: 'app-device-form',
  imports: [FormsModule, RouterLink, Icon, TPipe],
  templateUrl: './device-form.html',
})
export class DeviceForm implements OnInit {
  private api = inject(ApiService);
  private router = inject(Router);
  lookups = inject(LookupsService);

  id = input(0, { transform: numberAttribute });
  m: Partial<Device> = { condition: 'new', notes: '', maintenance_frequency: null };
  today = new Date().toISOString().slice(0, 10);
  frequencies = Object.entries(FREQUENCY_LABELS);
  maintenanceTypes = MAINTENANCE_TYPES;
  busy = signal(false);
  error = signal('');
  errs = signal<Record<string, string>>({});

  ngOnInit(): void {
    this.lookups.load();
    if (this.id()) {
      this.api.get<{ device: Device }>(`devices/${this.id()}`).subscribe((r) => {
        const d = r.device;
        this.m = {
          asset_tag: d.asset_tag, serial_no: d.serial_no, device_type_id: d.device_type_id, brand: d.brand,
          model: d.model, condition: d.condition, notes: d.notes, date_received: d.date_received?.slice(0, 10) ?? null,
          device_code: d.device_code, start_date: d.start_date?.slice(0, 10) ?? null, maintenance_type: d.maintenance_type,
          maintenance_frequency: d.maintenance_frequency, last_service_date: d.last_service_date?.slice(0, 10) ?? null,
          next_service_date: d.next_service_date?.slice(0, 10) ?? null,
        };
      });
    }
  }

  save(): void {
    this.busy.set(true);
    this.error.set('');
    this.errs.set({});
    const req = this.id() ? this.api.put<Device>(`devices/${this.id()}`, this.m) : this.api.post<Device>('devices', this.m);
    req.subscribe({
      next: (d) => this.router.navigate(['/devices', d.id]),
      error: (e) => { this.error.set(errorText(e)); this.errs.set(fieldErrors(e)); this.busy.set(false); },
    });
  }
}
