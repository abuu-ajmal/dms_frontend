import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { IdleService } from '../../core/idle.service';
import { Role } from '../../core/models';
import { Icon } from '../../shared/icon/icon';
import { LangSwitch } from '../../shared/lang-switch/lang-switch';
import { TPipe } from '../../shared/t.pipe';

interface NavItem { label: string; link: string; icon: string; roles?: Role[]; }
interface NavGroup { title: string; items: NavItem[]; }

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, LangSwitch, TPipe],
  templateUrl: './shell.html',
})
export class Shell implements OnInit, OnDestroy {
  auth = inject(AuthService);
  private api = inject(ApiService);
  private idle = inject(IdleService);
  private poll: ReturnType<typeof setInterval> | null = null;

  menuOpen = signal(false);
  userOpen = signal(false);
  unread = signal(0);
  pending = signal(0);
  /** Maintenance due today or overdue (maintenance staff and heads). */
  dueSoon = signal(0);

  private readonly all: NavGroup[] = [
    { title: 'Main', items: [
      { label: 'Dashboard', link: '/', icon: 'dashboard' },
      { label: 'Devices', link: '/devices', icon: 'devices' },
      { label: 'Scan device', link: '/scan', icon: 'scan' },
      { label: 'Incoming devices', link: '/assignments/incoming', icon: 'inbox' },
      { label: 'Sent devices', link: '/assignments/outgoing', icon: 'send', roles: ['head_of_unit', 'secretary_head', 'dicto'] },
      { label: 'Fault reports', link: '/maintenance', icon: 'wrench' },
      { label: 'Maintenance schedule', link: '/maintenance-schedule', icon: 'calendar', roles: ['maintenance_leader', 'head_of_unit'] },
      { label: 'Document register', link: '/documents', icon: 'file', roles: ['secretary_head', 'head_of_unit'] },
      { label: 'Notifications', link: '/notifications', icon: 'bell' },
    ] },
    { title: 'Administration', items: [
      { label: 'Users', link: '/admin/users', icon: 'users', roles: ['admin'] },
      { label: 'Facilities and offices', link: '/admin/organization', icon: 'building', roles: ['admin'] },
      { label: 'Audit log', link: '/admin/audit', icon: 'shield', roles: ['admin'] },
    ] },
  ];

  groups = computed(() =>
    this.all
      .map((g) => ({ ...g, items: g.items.filter((i) => !i.roles || this.auth.hasRole(...i.roles)) }))
      .filter((g) => g.items.length > 0),
  );

  initials = computed(() =>
    (this.auth.user()?.name ?? '?').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join(''),
  );

  ngOnInit(): void {
    this.idle.start();
    this.loadCounts();
    this.poll = setInterval(() => this.loadCounts(), 60_000);
  }

  ngOnDestroy(): void {
    this.idle.stop();
    if (this.poll) clearInterval(this.poll);
  }

  private loadCounts(): void {
    this.api.get<{ count: number }>('notifications/unread-count').subscribe({ next: (r) => this.unread.set(r.count), error: () => undefined });
    this.api.get<{ pending_incoming: number }>('dashboard').subscribe({ next: (r) => this.pending.set(r.pending_incoming), error: () => undefined });
    if (this.auth.hasRole('maintenance_leader', 'head_of_unit')) {
      this.api.get<{ today: number; overdue: number }>('maintenance-schedules/summary')
        .subscribe({ next: (r) => this.dueSoon.set(r.today + r.overdue), error: () => undefined });
    }
  }
}
