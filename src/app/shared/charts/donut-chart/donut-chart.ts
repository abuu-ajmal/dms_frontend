import { Component, computed, input, signal } from '@angular/core';
import { TPipe } from '../../t.pipe';
import { SERIES, ChartItem, Tip } from '../chart-utils';
import { ChartTip } from '../chart-tip/chart-tip';

/* ------------------------------------------------------------------ Donut (part of a whole) */
@Component({
  selector: 'app-donut-chart',
  imports: [ChartTip, TPipe],
  templateUrl: './donut-chart.html',
})
export class DonutChart {
  items = input.required<ChartItem[]>();
  centerLabel = input('');
  table = input(false);
  hover = signal(-1);

  total = computed(() => this.items().reduce((s, i) => s + i.value, 0));

  arcs = computed(() => {
    const total = this.total() || 1;
    const items = this.items().filter((i) => i.value > 0);
    const gap = items.length > 1 ? 0.012 : 0; // small surface gap between slices
    let a0 = -Math.PI / 2;
    return items.map((it, idx) => {
      const sweep = (it.value / total) * Math.PI * 2;
      const s = a0 + gap, e = a0 + sweep - gap;
      a0 += sweep;
      return { ...it, color: it.color ?? SERIES[idx % SERIES.length], pct: Math.round((it.value / total) * 100), d: this.arc(s, Math.max(s + 0.001, e)) };
    });
  });

  private arc(s: number, e: number): string {
    const R = 92, r = 62, cx = 100, cy = 100;
    if (e - s >= Math.PI * 2 - 0.01) e = s + Math.PI * 2 - 0.001;
    const large = e - s > Math.PI ? 1 : 0;
    const p = (rad: number, a: number) => `${(cx + rad * Math.cos(a)).toFixed(2)},${(cy + rad * Math.sin(a)).toFixed(2)}`;
    return `M${p(R, s)}A${R},${R} 0 ${large} 1 ${p(R, e)}L${p(r, e)}A${r},${r} 0 ${large} 0 ${p(r, s)}Z`;
  }

  tip = computed<Tip | null>(() => {
    const a = this.arcs()[this.hover()];
    if (!a) return null;
    return { x: 50, y: 4, title: a.label, rows: [{ color: a.color, label: `${a.pct}%`, value: String(a.value) }] };
  });
}
