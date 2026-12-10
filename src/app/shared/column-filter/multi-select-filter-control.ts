import { Component, effect, input, output, signal } from '@angular/core';
import { EntityColumnFilter, EntityReferenceOption } from '../../domain/master-data';
import { updateSelection } from '../selection';

@Component({
  host: { class: 'grid min-w-0 content-start gap-2' },
  selector: 'app-multi-select-filter-control',
  templateUrl: './multi-select-filter-control.html',
})
export class MultiSelectFilterControl {
  readonly key = input.required<string>();
  readonly label = input.required<string>();
  readonly options = input<readonly EntityReferenceOption[]>([]);
  readonly filter = input<Extract<EntityColumnFilter, { type: 'multiSelect' }> | null>(null);
  readonly filterChange = output<EntityColumnFilter | null>();

  protected readonly optionQuery = signal('');

  constructor() {
    effect(() => {
      if (this.filter() === null) {
        this.optionQuery.set('');
      }
    });
  }

  protected filteredOptions(): readonly EntityReferenceOption[] {
    const query = this.optionQuery().trim().toLocaleLowerCase();
    return query
      ? this.options().filter((option) =>
          option.label.toLocaleLowerCase().includes(query),
        )
      : this.options();
  }

  protected isSelected(value: string): boolean {
    return this.filter()?.values.includes(value) ?? false;
  }

  protected onOptionSearch(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.optionQuery.set(event.target.value);
    }
  }

  protected onOptionToggle(value: string, event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) {
      return;
    }
    this.filterChange.emit({
      type: 'multiSelect',
      values: updateSelection(this.filter()?.values ?? [], value, event.target.checked),
    });
  }
}
