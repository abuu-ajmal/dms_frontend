import { Component, ElementRef, OnDestroy, inject, input, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../../../core/api.service';
import { tr } from '../../../core/i18n.service';
import { errorText } from '../../../shared/errors';
import { Icon } from '../../../shared/icon/icon';
import { TPipe } from '../../../shared/t.pipe';

interface Detector { detect(src: HTMLVideoElement): Promise<{ rawValue: string }[]>; }

/**
 * Find a device from its label: a QR link (/scan/<code>), a USB barcode scanner (types the code + Enter),
 * typing the code, or the phone camera where the browser supports it.
 */
@Component({
  selector: 'app-scan',
  imports: [FormsModule, Icon, TPipe],
  templateUrl: './scan.html',
})
export class Scan implements OnDestroy {
  private api = inject(ApiService);
  private router = inject(Router);
  /** Set when opened from a QR link: /scan/<code>. */
  code = input('');
  box = viewChild<ElementRef<HTMLInputElement>>('box');
  video = viewChild<ElementRef<HTMLVideoElement>>('video');

  value = '';
  busy = signal(false);
  error = signal('');
  scanning = signal(false);
  readonly cameraSupported = 'BarcodeDetector' in window && !!navigator.mediaDevices?.getUserMedia;
  private stream: MediaStream | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    if (this.code()) {
      this.value = this.code();
      this.find(this.code());
    }
  }

  find(raw: string): void {
    const code = this.extract(raw);
    if (!code) return;
    this.busy.set(true);
    this.error.set('');
    this.api.get<{ id: number }>('devices/lookup', { code }).subscribe({
      next: (r) => { this.stopCamera(); this.router.navigate(['/devices', r.id], { replaceUrl: true }); },
      error: (e) => {
        this.busy.set(false);
        this.error.set(errorText(e));
        this.value = '';
        this.box()?.nativeElement.focus();
      },
    });
  }

  /** A scanned QR holds a full link; keep only the code after /scan/. */
  private extract(raw: string): string {
    const text = raw.trim();
    const m = text.match(/\/scan\/([^/?#]+)/);
    return (m ? decodeURIComponent(m[1]) : text).slice(0, 100);
  }

  async startCamera(): Promise<void> {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      this.scanning.set(true);
      setTimeout(() => {
        const v = this.video()?.nativeElement;
        if (!v || !this.stream) return;
        v.srcObject = this.stream;
        v.play();
        const Ctor = (window as unknown as { BarcodeDetector: new (o: object) => Detector }).BarcodeDetector;
        const detector = new Ctor({ formats: ['qr_code', 'code_128'] });
        const tick = async () => {
          if (!this.scanning()) return;
          try {
            const found = await detector.detect(v);
            if (found.length) { this.find(found[0].rawValue); return; }
          } catch { /* frame not ready */ }
          this.timer = setTimeout(tick, 300);
        };
        tick();
      });
    } catch {
      this.error.set(tr('Camera could not be opened.'));
    }
  }

  stopCamera(): void {
    this.scanning.set(false);
    if (this.timer) clearTimeout(this.timer);
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
  }

  ngOnDestroy(): void { this.stopCamera(); }
}
