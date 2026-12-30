import { Component, input, output } from '@angular/core';
import {
  EntityColumnFilter,
  EntityColumnFilterDefinition,
  EntityReferenceOption,
} from '../../../domain/master-data';
import { DateRangeFilterControl } from '../date-range-filter-control/date-range-filter-control';
import { MultiSelectFilterControl } from '../multi-select-filter-control/multi-select-filter-control';
import { NumberRangeFilterControl } from '../number-range-filter-control/number-range-filter-control';
import { TextFilterControl } from '../text-filter-control/text-filter-control';

@Component({
  imports: [
    DateRangeFilterControl,
    MultiSelectFilterControl,
    NumberRangeFilterControl,
    TextFilterControl,
  ],
  selector: 'app-column-filter',
  templateUrl: './column-filter.html',
})
export class ColumnFilter {
  readonly definition = input.required<EntityColumnFilterDefinition>();
  readonly filter = input<EntityColumnFilter | null>(null);
  readonly filterChange = output<EntityColumnFilter | null>();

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

  protected clearFilter(): void {
    this.filterChange.emit(null);
  }

  protected textFilter(): Extract<EntityColumnFilter, { type: 'text' }> | null {
    const filter = this.filter();
    return filter?.type === 'text' ? filter : null;
  }

  protected dateRangeFilter(): Extract<EntityColumnFilter, { type: 'dateRange' }> | null {
    const filter = this.filter();
    return filter?.type === 'dateRange' ? filter : null;
  }

  protected numberRangeFilter(): Extract<EntityColumnFilter, { type: 'numberRange' }> | null {
    const filter = this.filter();
    return filter?.type === 'numberRange' ? filter : null;
  }

  protected multiSelectFilter(): Extract<EntityColumnFilter, { type: 'multiSelect' }> | null {
    const filter = this.filter();
    return filter?.type === 'multiSelect' ? filter : null;
  }

  protected multiSelectOptions(): readonly EntityReferenceOption[] {
    const definition = this.definition();
    return definition.type === 'multiSelect' ? definition.options : [];
  }
}
