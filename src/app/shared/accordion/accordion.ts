import { Component, input, signal } from '@angular/core';

@Component({
  selector: 'app-accordion',
  host: { class: 'block border-b border-[#e5eae6] last:border-b-0' },
  templateUrl: './accordion.html',
})
export class Accordion {
  readonly title = input.required<string>();
  protected readonly expanded = signal(false);
}
