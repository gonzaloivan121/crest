import { Component, input, linkedSignal, output, signal } from '@angular/core';
import {
  EntityColumnFilter,
  EntityColumnFilterDefinition,
  FilterJoin,
  filterJoins,
  filterOperators,
  isDateRangeInvalid,
  isFilterJoin,
  isFilterOperator,
  TextFilterCondition,
} from '../../domain/master-data';

const maxConditions = 5;
const blankCondition: TextFilterCondition = { operator: 'contains', value: '', join: 'and' };

@Component({
  selector: 'app-column-filter',
  templateUrl: './column-filter.html',
})
export class ColumnFilter {
  readonly definition = input.required<EntityColumnFilterDefinition>();
  readonly filter = input<EntityColumnFilter | null>(null);
  readonly filterChange = output<EntityColumnFilter | null>();
  protected readonly optionQuery = signal('');
  protected readonly operators = Object.entries(filterOperators).map(([key, label]) => ({ key, label }));
  protected readonly joins = Object.entries(filterJoins).map(([key, label]) => ({ key, label }));
  // Blank rows are inactive, so the parent drops them; keep them here until the user removes them.
  protected readonly conditions = linkedSignal<
    EntityColumnFilter | null,
    readonly TextFilterCondition[]
  >({
    source: this.filter,
    computation: (filter, previous) => {
      if (filter?.type === 'text') return filter.conditions;
      const kept = previous?.value;
      return kept && kept.every((condition) => condition.value.trim() === '')
        ? kept
        : [blankCondition];
    },
  });

  protected canAddCondition(): boolean {
    return this.conditions().length < maxConditions;
  }

  protected selectedValues(): readonly string[] {
    const filter = this.filter();
    return filter?.type === 'multiSelect' ? filter.values : [];
  }

  protected isSelected(value: string): boolean {
    return this.selectedValues().includes(value);
  }

  protected numberBound(bound: 'min' | 'max'): number | '' {
    const filter = this.filter();
    const value = filter?.type === 'numberRange' ? filter[bound] : null;
    return value ?? '';
  }

  protected dateBound(bound: 'from' | 'to'): string {
    const filter = this.filter();
    return filter?.type === 'dateRange' ? (filter[bound] ?? '') : '';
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

  protected suffix(index: number): string {
    return index === 0 ? '' : `-${index}`;
  }

  protected activeSummary(): string {
    const filter = this.filter();
    if (!filter) {
      return '';
    }
    switch (filter.type) {
      case 'multiSelect':
        return filter.values.length ? `${filter.values.length} selected` : '';
      case 'numberRange':
        return filter.min !== null || filter.max !== null ? 'Range active' : '';
      case 'dateRange':
        return filter.from !== null || filter.to !== null ? 'Date range active' : '';
      case 'text': {
        const active = filter.conditions.filter((condition) => condition.value.trim()).length;
        return active === 0 ? '' : active === 1 ? 'Text active' : `${active} conditions`;
      }
    }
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

  protected dateRangeInvalid(): boolean {
    const filter = this.filter();
    return filter?.type === 'dateRange' && isDateRangeInvalid(filter);
  }

  protected onConditionValue(index: number, event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.updateCondition(index, { value: event.target.value });
    }
  }

  protected onConditionOperator(index: number, event: Event): void {
    if (event.target instanceof HTMLSelectElement && isFilterOperator(event.target.value)) {
      this.updateCondition(index, { operator: event.target.value });
    }
  }

  protected setConditionJoin(index: number, join: string): void {
    if (isFilterJoin(join)) {
      this.updateCondition(index, { join });
    }
  }

  protected addCondition(join: FilterJoin = 'and'): void {
    if (!this.canAddCondition()) return;
    this.setConditions([...this.conditions(), { ...blankCondition, join }]);
  }

  protected removeCondition(index: number): void {
    const remaining = this.conditions().filter((_, position) => position !== index);
    this.setConditions(remaining.length > 0 ? remaining : [blankCondition]);
  }

  private updateCondition(index: number, changes: Partial<TextFilterCondition>): void {
    this.setConditions(
      this.conditions().map((condition, position) =>
        position === index ? { ...condition, ...changes } : condition,
      ),
    );
  }

  private setConditions(conditions: readonly TextFilterCondition[]): void {
    this.conditions.set(conditions);
    this.filterChange.emit({ type: 'text', conditions });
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

  protected onDateInput(bound: 'from' | 'to', event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) {
      return;
    }
    const current = this.filter();
    const from = current?.type === 'dateRange' ? current.from : null;
    const to = current?.type === 'dateRange' ? current.to : null;
    const value = event.target.value === '' ? null : event.target.value;
    this.filterChange.emit({
      type: 'dateRange',
      from: bound === 'from' ? value : from,
      to: bound === 'to' ? value : to,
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
    this.conditions.set([blankCondition]);
    this.filterChange.emit(null);
  }
}
