import { Component, input, output, signal } from '@angular/core';
import {
  EntityColumnFilter,
  EntityColumnFilterDefinition,
} from '../../domain/master-data';

@Component({
  selector: 'app-column-filter',
  templateUrl: './column-filter.html',
})
export class ColumnFilter {
  readonly definition = input.required<EntityColumnFilterDefinition>();
  readonly filter = input<EntityColumnFilter | null>(null);
  readonly filterChange = output<EntityColumnFilter | null>();
  protected readonly optionQuery = signal('');
  protected readonly textOperatorOverride = signal<
    'contains' | 'equals' | 'startsWith' | 'endsWith'
  >('contains');

  protected selectedValues(): readonly string[] {
    const filter = this.filter();
    return filter?.type === 'multiSelect' ? filter.values : [];
  }

  protected isSelected(value: string): boolean {
    return this.selectedValues().includes(value);
  }

  protected textOperator(): 'contains' | 'equals' | 'startsWith' | 'endsWith' {
    const filter = this.filter();
    return filter?.type === 'text' ? filter.operator : this.textOperatorOverride();
  }

  protected textValue(): string {
    const filter = this.filter();
    return filter?.type === 'text' ? filter.value : '';
  }

  protected numberBound(bound: 'min' | 'max'): number | '' {
    const filter = this.filter();
    const value = filter?.type === 'numberRange' ? filter[bound] : null;
    return value ?? '';
  }

  protected filteredOptions() {
    const definition = this.definition();
    if (definition.type !== 'multiSelect') {
      return [];
    }

    const query = this.optionQuery().trim().toLocaleLowerCase();
    return query
      ? definition.options.filter((option) =>
          option.label.toLocaleLowerCase().includes(query),
        )
      : definition.options;
  }

  protected activeSummary(): string {
    const filter = this.filter();
    if (!filter) {
      return '';
    }
    if (filter.type === 'multiSelect') {
      return filter.values.length ? `${filter.values.length} selected` : '';
    }
    if (filter.type === 'numberRange') {
      return filter.min !== null || filter.max !== null ? 'Range active' : '';
    }
    return filter.value.trim() ? 'Text active' : '';
  }

  protected rangeInvalid(): boolean {
    const filter = this.filter();
    return (
      filter?.type === 'numberRange' &&
      filter.min !== null &&
      filter.max !== null &&
      filter.min > filter.max
    );
  }

  protected onTextInput(event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) {
      return;
    }
    const current = this.filter();
    const operator = current?.type === 'text' ? current.operator : this.textOperatorOverride();
    this.filterChange.emit({ type: 'text', operator, value: event.target.value });
  }

  protected onTextOperatorChange(event: Event): void {
    if (!(event.target instanceof HTMLSelectElement)) {
      return;
    }
    const current = this.filter();
    const value = current?.type === 'text' ? current.value : '';
    const operator = event.target.value;
    if (
      operator !== 'contains' &&
      operator !== 'equals' &&
      operator !== 'startsWith' &&
      operator !== 'endsWith'
    ) {
      return;
    }
    this.textOperatorOverride.set(operator);
    this.filterChange.emit({ type: 'text', operator, value });
  }

  protected onOptionSearch(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.optionQuery.set(event.target.value);
    }
  }

  protected onNumberInput(bound: 'min' | 'max', event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) {
      return;
    }
    const current = this.filter();
    const min = current?.type === 'numberRange' ? current.min : null;
    const max = current?.type === 'numberRange' ? current.max : null;
    const value = event.target.value === '' ? null : Number(event.target.value);
    this.filterChange.emit({
      type: 'numberRange',
      min: bound === 'min' ? value : min,
      max: bound === 'max' ? value : max,
    });
  }

  protected onOptionToggle(value: string, event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) {
      return;
    }
    const selected = new Set(this.selectedValues());
    if (event.target.checked) {
      selected.add(value);
    } else {
      selected.delete(value);
    }
    this.filterChange.emit({
      type: 'multiSelect',
      values: [...selected],
    });
  }

  protected clearFilter(): void {
    this.optionQuery.set('');
    this.textOperatorOverride.set('contains');
    this.filterChange.emit(null);
  }
}
