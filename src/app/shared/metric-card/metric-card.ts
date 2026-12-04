import { Component, input } from '@angular/core';

@Component({
  selector: 'app-metric-card',
  templateUrl: './metric-card.html',
})
export class MetricCard {
  readonly label = input.required<string>();
  readonly value = input.required<number>();
  readonly detail = input.required<string>();
  readonly tone = input<'green' | 'amber'>('green');
}
