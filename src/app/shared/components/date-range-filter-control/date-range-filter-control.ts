import { Component, input, output } from '@angular/core';
import { EntityColumnFilter, isDateRangeInvalid } from '../../../domain/master-data';

@Component({
  host: { class: 'grid min-w-0 content-start gap-2' },
  selector: 'app-date-range-filter-control',
  templateUrl: './date-range-filter-control.html',
})
export class DateRangeFilterControl {
  readonly key = input.required<string>();
  readonly label = input.required<string>();
  readonly filter = input<Extract<EntityColumnFilter, { type: 'dateRange' }> | null>(null);
  readonly filterChange = output<EntityColumnFilter | null>();

  protected dateBound(bound: 'from' | 'to'): string {
    return this.filter()?.[bound] ?? '';
  }

  protected dateRangeInvalid(): boolean {
    const filter = this.filter();
    return filter !== null && isDateRangeInvalid(filter);
  }

  protected onDateInput(bound: 'from' | 'to', event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) {
      return;
    }
    const current = this.filter();
    const from = current?.from ?? null;
    const to = current?.to ?? null;
    const value = event.target.value === '' ? null : event.target.value;
    this.filterChange.emit({
      type: 'dateRange',
      from: bound === 'from' ? value : from,
      to: bound === 'to' ? value : to,
    });
  }
}
