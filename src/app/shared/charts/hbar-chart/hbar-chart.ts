import { Component, computed, input } from '@angular/core';
import { TPipe } from '../../t.pipe';
import { SERIES, ChartItem } from '../chart-utils';

/* ------------------------------------------------------------------ Horizontal bars (ranking) */
@Component({
  selector: 'app-hbar-chart',
  imports: [TPipe],
  templateUrl: './hbar-chart.html',
})
export class HBarChart {
  items = input.required<ChartItem[]>();
  color = input(SERIES[0]);
  table = input(false);

  bars = computed(() => {
    const max = Math.max(1, ...this.items().map((i) => i.value));
    return [...this.items()].sort((a, b) => b.value - a.value)
      .map((i) => ({ ...i, color: i.color ?? this.color(), pct: Math.max(1.5, (i.value / max) * 100) }));
  });
}
