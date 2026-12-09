import { Component, OnDestroy, OnInit, inject, input, numberAttribute, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../core/api.service';
import { MaintenanceReport } from '../../../core/models';
import { DmsDatePipe } from '../../../shared/date.pipe';
import { errorText } from '../../../shared/errors';
import { Icon } from '../../../shared/icon/icon';
import { DeviceStatusPipe, ReportStatusPipe } from '../../../shared/labels.pipe';
import { TPipe } from '../../../shared/t.pipe';

@Component({
  selector: 'app-report-detail',
  imports: [FormsModule, RouterLink, Icon, TPipe, DmsDatePipe, ReportStatusPipe, DeviceStatusPipe],
  templateUrl: './report-detail.html',
})
export class ReportDetail implements OnInit, OnDestroy {
  private api = inject(ApiService);
  id = input.required({ transform: numberAttribute });

  report = signal<MaintenanceReport | null>(null);
  canUpdate = signal(false);
  canComment = signal(false);
  photoUrl = signal<string | null>(null);
  busy = signal(false);
  error = signal('');
  body = '';
  statusForm = { status: 'in_progress', resolution: '' };

  ngOnInit(): void { this.load(); }

  ngOnDestroy(): void {
    const url = this.photoUrl();
    if (url) URL.revokeObjectURL(url);
  }

  load(): void {
    this.api.get<{ report: MaintenanceReport; can: { update_status: boolean; comment: boolean } }>(`reports/${this.id()}`).subscribe({
      next: (r) => {
        this.report.set(r.report);
        this.canUpdate.set(r.can.update_status);
        this.canComment.set(r.can.comment);
        if (r.report.has_photo && !this.photoUrl()) {
          // Fetched with the auth header, shown from a local blob URL.
          this.api.blob(`reports/${this.id()}/photo`).subscribe((b) => this.photoUrl.set(URL.createObjectURL(b)));
        }
      },
      error: (e) => this.error.set(errorText(e)),
    });
  }

  updateStatus(): void { this.run(this.api.patch(`reports/${this.id()}/status`, this.statusForm)); }

  comment(): void {
    this.run(this.api.post(`reports/${this.id()}/comments`, { body: this.body }), () => (this.body = ''));
  }

  private run(obs: ReturnType<ApiService['post']>, after?: () => void): void {
    this.busy.set(true);
    this.error.set('');
    obs.subscribe({
      next: () => { after?.(); this.busy.set(false); this.load(); },
      error: (e) => { this.error.set(errorText(e)); this.busy.set(false); },
    });
  }
}
