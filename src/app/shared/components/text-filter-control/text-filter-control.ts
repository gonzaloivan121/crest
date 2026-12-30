import { Component, input, linkedSignal, output } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import {
  EntityColumnFilter,
  FilterJoin,
  filterJoins,
  filterOperators,
  isFilterJoin,
  isFilterOperator,
  TextFilterCondition,
} from '../../../domain/master-data';

const maxConditions = 5;
const blankCondition: TextFilterCondition = { operator: 'contains', value: '', join: 'and' };

@Component({
  imports: [NgIcon],
  host: { class: 'grid min-w-0 content-start gap-2' },
  selector: 'app-text-filter-control',
  templateUrl: './text-filter-control.html',
})
export class TextFilterControl {
  readonly key = input.required<string>();
  readonly label = input.required<string>();
  readonly filter = input<Extract<EntityColumnFilter, { type: 'text' }> | null>(null);
  readonly filterChange = output<EntityColumnFilter | null>();

  protected readonly operators = Object.entries(filterOperators).map(([key, label]) => ({
    key,
    label,
  }));
  protected readonly joins = Object.entries(filterJoins).map(([key, label]) => ({ key, label }));
  protected readonly conditions = linkedSignal<
    Extract<EntityColumnFilter, { type: 'text' }> | null,
    readonly TextFilterCondition[]
  >({
    source: this.filter,
    computation: (filter, previous) => {
      if (filter) return filter.conditions;
      const kept = previous?.value;
      return kept && kept.every((condition) => condition.value.trim() === '')
        ? kept
        : [blankCondition];
    },
  });

  protected canAddCondition(): boolean {
    return this.conditions().length < maxConditions;
  }

  protected suffix(index: number): string {
    return index === 0 ? '' : `-${index}`;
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
}
