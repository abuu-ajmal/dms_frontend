import { Component, input } from '@angular/core';
import { Tip } from '../chart-utils';

@Component({
  selector: 'app-chart-tip',
  templateUrl: './chart-tip.html',
})
export class ChartTip {
  tip = input<Tip | null>(null);
}
