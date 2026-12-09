import { Injectable, inject, signal } from '@angular/core';
import { ApiService } from './api.service';
import { Lookups } from './models';

@Injectable({ providedIn: 'root' })
export class LookupsService {
  private api = inject(ApiService);
  readonly data = signal<Lookups | null>(null);

  load(force = false): void {
    if (this.data() && !force) return;
    this.api.get<Lookups>('lookups').subscribe((d) => this.data.set(d));
  }
}
