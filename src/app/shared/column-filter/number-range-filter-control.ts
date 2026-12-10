import { Component, input, output } from '@angular/core';
import { EntityColumnFilter } from '../../domain/master-data';

@Component({
  host: { class: 'grid min-w-0 content-start gap-2' },
  selector: 'app-number-range-filter-control',
  templateUrl: './number-range-filter-control.html',
})
export class NumberRangeFilterControl {
  readonly key = input.required<string>();
  readonly label = input.required<string>();
  readonly filter = input<Extract<EntityColumnFilter, { type: 'numberRange' }> | null>(null);
  readonly filterChange = output<EntityColumnFilter | null>();

  protected numberBound(bound: 'min' | 'max'): number | '' {
    return this.filter()?.[bound] ?? '';
  }

  protected rangeInvalid(): boolean {
    const filter = this.filter();
    return filter !== null &&
      filter.min !== null &&
      filter.max !== null &&
      filter.min > filter.max;
  }

  protected onNumberInput(bound: 'min' | 'max', event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) {
      return;
    }
    const current = this.filter();
    const min = current?.min ?? null;
    const max = current?.max ?? null;
    const value = event.target.value === '' ? null : Number(event.target.value);
    this.filterChange.emit({
      type: 'numberRange',
      min: bound === 'min' ? value : min,
      max: bound === 'max' ? value : max,
    });
  }
}
