import { Component, input, output } from '@angular/core';
import { Icon } from '../icon/icon';
import { TPipe } from '../t.pipe';

@Component({
  selector: 'app-modal',
  imports: [Icon, TPipe],
  templateUrl: './modal.html',
})
export class Modal {
  title = input.required<string>();
  wide = input(false);
  closed = output<void>();
}
