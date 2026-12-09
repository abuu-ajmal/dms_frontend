import { Component, computed, input, signal } from '@angular/core';
import { TPipe } from '../../t.pipe';
import { SERIES, ChartItem, ticks, Tip } from '../chart-utils';
import { ChartTip } from '../chart-tip/chart-tip';

/* ------------------------------------------------------------------ Column chart (ordered groups) */
@Component({
  selector: 'app-column-chart',
  imports: [ChartTip, TPipe],
  templateUrl: './column-chart.html',
})
export class ColumnChart {
  items = input.required<ChartItem[]>();
  color = input(SERIES[0]);
  table = input(false);
  hover = signal(-1);

  readonly W = 400; readonly H = 200; readonly L = 30; readonly B = 30; readonly T = 10;
  yTicks = computed(() => ticks(Math.max(0, ...this.items().map((i) => i.value))));
  slot = computed(() => (this.W - this.L) / Math.max(1, this.items().length));

  y(v: number): number {
    const top = this.yTicks().at(-1) || 1;
    return this.T + (1 - v / top) * (this.H - this.T - this.B);
  }
  /** Column with 4px rounded top, flat on the baseline. */
  col(i: number, v: number): string {
    const w = Math.min(46, this.slot() * 0.6);
    const x = this.L + i * this.slot() + (this.slot() - w) / 2;
    const base = this.H - this.B, top = this.y(v);
    const h = base - top;
    if (h <= 0) return '';
    const r = Math.min(4, h, w / 2);
    return `M${x},${base}V${top + r}Q${x},${top} ${x + r},${top}H${x + w - r}Q${x + w},${top} ${x + w},${top + r}V${base}Z`;
  }
  tip = computed<Tip | null>(() => {
    const c = this.items()[this.hover()];
    if (!c) return null;
    const x = ((this.L + (this.hover() + 0.5) * this.slot()) / this.W) * 100;
    return { x, y: 4, title: c.label, rows: [{ color: c.color ?? this.color(), label: '', value: String(c.value) }] };
  });
}
