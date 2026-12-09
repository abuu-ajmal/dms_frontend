import { Component, computed, input, signal } from '@angular/core';
import { TPipe } from '../../t.pipe';
import { LineSeries, ticks, Tip } from '../chart-utils';
import { ChartTip } from '../chart-tip/chart-tip';

/* ------------------------------------------------------------------ Line chart (trend) */
@Component({
  selector: 'app-line-chart',
  imports: [ChartTip, TPipe],
  templateUrl: './line-chart.html',
})
export class LineChart {
  labels = input.required<string[]>();
  series = input.required<LineSeries[]>();
  label = input('');
  table = input(false);

  readonly W = 640; readonly H = 240; readonly L = 34; readonly R = 12; readonly T = 12; readonly B = 6;
  hover = signal(-1);

  yTicks = computed(() => ticks(Math.max(0, ...this.series().flatMap((s) => s.values))));
  step = computed(() => (this.W - this.L - this.R) / Math.max(1, this.labels().length - 1));

  x(i: number): number { return this.L + i * this.step(); }
  y(v: number): number {
    const top = this.yTicks().at(-1) || 1;
    return this.T + (1 - v / top) * (this.H - this.T - this.B);
  }
  path(values: number[]): string {
    return values.map((v, i) => `${i ? 'L' : 'M'}${this.x(i).toFixed(1)},${this.y(v).toFixed(1)}`).join('');
  }
  showLabel(i: number): boolean {
    const n = this.labels().length;
    const every = n > 12 ? 3 : n > 8 ? 2 : 1;
    // Count from the last month so it is always shown and labels never crowd together.
    return (n - 1 - i) % every === 0;
  }

  tip = computed<Tip | null>(() => {
    const i = this.hover();
    if (i < 0) return null;
    const pct = (this.x(i) / this.W) * 100;
    return {
      x: pct, y: 8, title: this.labels()[i],
      rows: this.series().map((s) => ({ color: s.color, label: s.name, value: String(s.values[i]) })),
    } as Tip;
  });
}
