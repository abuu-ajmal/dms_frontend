import { Routes } from '@angular/router';
import { authGuard, guestGuard, roleGuard, signedInGuard } from './core/guards';
import { Shell } from './layout/shell/shell';

export const routes: Routes = [
  { path: 'login', canActivate: [guestGuard], loadComponent: () => import('./features/auth/login/login').then((m) => m.Login), title: 'Sign in' },
  { path: 'change-password', canActivate: [signedInGuard], loadComponent: () => import('./features/auth/change-password/change-password').then((m) => m.ChangePassword), title: 'Change password' },
  {
    path: '',
    component: Shell,
    canActivate: [authGuard],
    canActivateChild: [authGuard],
    children: [
      { path: '', loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard), title: 'Dashboard' },
      { path: 'devices', loadComponent: () => import('./features/devices/device-list/device-list').then((m) => m.DeviceList), title: 'Devices' },
      { path: 'devices/new', canActivate: [roleGuard('admin', 'maintenance_leader')], loadComponent: () => import('./features/devices/device-form/device-form').then((m) => m.DeviceForm), title: 'Add device' },
      { path: 'devices/import', canActivate: [roleGuard('admin', 'maintenance_leader')], loadComponent: () => import('./features/devices/device-import/device-import').then((m) => m.DeviceImport), title: 'Import devices' },
      { path: 'devices/labels', loadComponent: () => import('./features/devices/labels/labels').then((m) => m.DeviceLabels), title: 'Print barcode labels' },
      { path: 'scan', loadComponent: () => import('./features/devices/scan/scan').then((m) => m.Scan), title: 'Scan device' },
      { path: 'scan/:code', loadComponent: () => import('./features/devices/scan/scan').then((m) => m.Scan), title: 'Scan device' },
      { path: 'devices/:id', loadComponent: () => import('./features/devices/device-detail/device-detail').then((m) => m.DeviceDetail), title: 'Device' },
      { path: 'devices/:id/edit', canActivate: [roleGuard('admin', 'maintenance_leader')], loadComponent: () => import('./features/devices/device-form/device-form').then((m) => m.DeviceForm), title: 'Edit device' },
      { path: 'assignments/incoming', loadComponent: () => import('./features/assignments/incoming/incoming').then((m) => m.Incoming), title: 'Incoming devices' },
      { path: 'assignments/outgoing', canActivate: [roleGuard('head_of_unit', 'secretary_head', 'dicto')], loadComponent: () => import('./features/assignments/outgoing/outgoing').then((m) => m.Outgoing), title: 'Sent devices' },
      { path: 'assignments', redirectTo: 'assignments/incoming', pathMatch: 'full' },
      { path: 'maintenance', loadComponent: () => import('./features/maintenance/report-list/report-list').then((m) => m.ReportList), title: 'Fault reports' },
      { path: 'maintenance-schedule', canActivate: [roleGuard('maintenance_leader', 'head_of_unit')], loadComponent: () => import('./features/maintenance/schedule/schedule').then((m) => m.Schedule), title: 'Maintenance schedule' },
      { path: 'maintenance/:id', loadComponent: () => import('./features/maintenance/report-detail/report-detail').then((m) => m.ReportDetail), title: 'Fault report' },
      { path: 'documents', canActivate: [roleGuard('secretary_head', 'head_of_unit')], loadComponent: () => import('./features/documents/documents').then((m) => m.Documents), title: 'Document register' },
      { path: 'notifications', loadComponent: () => import('./features/notifications/notifications').then((m) => m.Notifications), title: 'Notifications' },
      { path: 'admin/users', canActivate: [roleGuard('admin')], loadComponent: () => import('./features/admin/users/users').then((m) => m.Users), title: 'Users' },
      { path: 'admin/organization', canActivate: [roleGuard('admin')], loadComponent: () => import('./features/admin/organization/organization').then((m) => m.Organization), title: 'Facilities and offices' },
      { path: 'admin/audit', canActivate: [roleGuard('admin')], loadComponent: () => import('./features/admin/audit-log/audit-log').then((m) => m.AuditLog), title: 'Audit log' },
    ],
  },
  { path: '**', redirectTo: '' },
];
