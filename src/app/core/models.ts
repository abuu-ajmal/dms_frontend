export type Role = 'admin' | 'maintenance_leader' | 'head_of_unit' | 'secretary_head' | 'dicto' | 'holder';
export type DeviceStatus = 'registered' | 'assigned' | 'in_use' | 'under_maintenance' | 'returned' | 'retired';
export type ReportStatus = 'open' | 'in_progress' | 'resolved' | 'not_repairable';

export interface Named { id: number; name: string; }

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  role_label: string;
  unit_id: number | null;
  office_id: number | null;
  room_id: number | null;
  unit?: Named | null;
  office?: Named | null;
  room?: Named | null;
  is_active: boolean;
  must_change_password: boolean;
  last_login_at: string | null;
}

export interface Device {
  id: number;
  asset_tag: string;
  serial_no: string;
  device_type_id: number;
  brand: string;
  model: string;
  date_received: string | null;
  condition: string;
  status: DeviceStatus;
  notes: string | null;
  device_code: string | null;
  start_date: string | null;
  maintenance_type: string | null;
  maintenance_frequency: string | null;
  last_service_date: string | null;
  next_service_date: string | null;
  lifetime_days?: number | null;
  fault_reported?: boolean;
  type?: Named;
  unit?: Named | null;
  office?: Named | null;
  room?: Named | null;
  holder?: Named | null;
  registered_by?: Named;
  assignments?: Assignment[];
  maintenance_reports?: MaintenanceReport[];
}

export interface Assignment {
  id: number;
  device_id: number;
  status: 'pending' | 'received' | 'returned' | 'cancelled';
  note: string | null;
  created_at: string;
  received_at: string | null;
  returned_at: string | null;
  device?: Device;
  assigned_by?: Named;
  to_user?: Named | null;
  to_office?: Named | null;
  to_room?: Named | null;
  to_unit?: Named | null;
  received_by?: Named | null;
}

export interface ReportComment { id: number; body: string; created_at: string; user: Named; }

export interface MaintenanceReport {
  id: number;
  device_id: number;
  title: string;
  description: string;
  status: ReportStatus;
  resolution: string | null;
  has_photo: boolean;
  created_at: string;
  closed_at: string | null;
  device?: Pick<Device, 'id' | 'asset_tag' | 'brand' | 'model' | 'status'>;
  reporter?: Named;
  assignee?: Named | null;
  comments?: ReportComment[];
}

export interface Page<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface Lookups {
  units: (Named & { code: string | null })[];
  offices: (Named & { unit_id: number })[];
  rooms: (Named & { office_id: number })[];
  device_types: Named[];
  roles: { value: Role; label: string }[];
}

export interface AppNotification {
  id: string;
  data: { kind: string; message: string; link: string | null };
  read_at: string | null;
  created_at: string;
}

// English labels; the t pipe translates them.
export const DEVICE_STATUS_LABELS: Record<DeviceStatus, string> = {
  registered: 'Registered',
  assigned: 'Sent (waiting)',
  in_use: 'In use',
  under_maintenance: 'Under maintenance',
  returned: 'Returned to store',
  retired: 'Retired',
};

export const ASSIGNMENT_STATUS_LABELS: Record<string, string> = {
  pending: 'Waiting for receipt',
  received: 'Received',
  returned: 'Returned',
  cancelled: 'Cancelled',
};

/** Routine maintenance frequency (as in the Ministry of Health ICT inventory sheet). */
export const FREQUENCY_LABELS: Record<string, string> = {
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  bi_annual: 'Bi-annual',
  annual: 'Annual',
};

/** Common routine maintenance tasks from the inventory sheet. */
export const MAINTENANCE_TYPES = ['System Cleaning & Update', 'Hardware Inspection'];

export const CONDITION_LABELS: Record<string, string> = {
  new: 'New',
  good: 'Good',
  fair: 'Fair',
  poor: 'Poor',
};

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  open: 'Open',
  in_progress: 'In progress',
  resolved: 'Resolved',
  not_repairable: 'Not repairable',
};
