import { Pipe, PipeTransform, inject } from '@angular/core';
import { I18nService } from '../core/i18n.service';
import {
  ASSIGNMENT_STATUS_LABELS, CONDITION_LABELS, DEVICE_STATUS_LABELS, DeviceStatus, REPORT_STATUS_LABELS, ReportStatus,
} from '../core/models';

abstract class LabelPipe implements PipeTransform {
  protected i18n = inject(I18nService);
  protected abstract labels: Record<string, string>;
  transform(v: string | null | undefined): string {
    return v ? this.i18n.t(this.labels[v] ?? v) : '';
  }
}

@Pipe({ name: 'deviceStatus', pure: false })
export class DeviceStatusPipe extends LabelPipe {
  protected labels = DEVICE_STATUS_LABELS as Record<DeviceStatus, string>;
}

@Pipe({ name: 'reportStatus', pure: false })
export class ReportStatusPipe extends LabelPipe {
  protected labels = REPORT_STATUS_LABELS as Record<ReportStatus, string>;
}

@Pipe({ name: 'assignmentStatus', pure: false })
export class AssignmentStatusPipe extends LabelPipe {
  protected labels = ASSIGNMENT_STATUS_LABELS;
}

@Pipe({ name: 'condition', pure: false })
export class ConditionPipe extends LabelPipe {
  protected labels = CONDITION_LABELS;
}
