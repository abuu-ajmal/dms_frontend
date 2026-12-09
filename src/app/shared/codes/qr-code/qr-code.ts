import { Component, computed, input } from '@angular/core';
import { create as createQr } from 'qrcode';

@Component({
  selector: 'app-qrcode',
  templateUrl: './qr-code.html',
  host: { class: 'qrcode' },
})
export class QrCode {
  value = input.required<string>();
  qr = computed(() => {
    const m = createQr(this.value(), { errorCorrectionLevel: 'M' }).modules;
    let path = '';
    for (let r = 0; r < m.size; r++) {
      for (let c = 0; c < m.size; c++) {
        if (m.get(r, c)) path += `M${c + 4},${r + 4}h1v1h-1z`;
      }
    }
    return { size: m.size, path };
  });
}
