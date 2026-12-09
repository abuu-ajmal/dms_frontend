import { Component, computed, input } from '@angular/core';
import { code128 } from '../code128';

@Component({
  selector: 'app-barcode',
  templateUrl: './barcode.html',
  host: { class: 'barcode' },
})
export class Barcode {
  value = input.required<string>();
  height = input(40);
  code = computed(() => code128(this.value()));
  path = computed(() => this.code().bars.map((b) => `M${b.x},0h${b.w}v${this.height()}h-${b.w}z`).join(''));
}
