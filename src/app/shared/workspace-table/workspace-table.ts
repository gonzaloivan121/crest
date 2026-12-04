import { Component, input, output } from '@angular/core';
import {
  EntityColumn,
  EntityColumnFilter,
  EntityColumnFilterDefinition,
  EntityColumnFilters,
  EntityKind,
  EntityReferenceData,
  EntityReferencePreview,
  EntitySortState,
  MasterDataRecord,
  TablePageSize,
  tablePageSizeOptions,
  fieldDisplayValue,
  isColumnFilterActive,
} from '../../domain/master-data';
import { ColumnFilter } from '../column-filter/column-filter';
import { ReferenceLink } from '../reference-link/reference-link';

@Component({
  imports: [ColumnFilter, ReferenceLink],
  selector: 'app-workspace-table',
  templateUrl: './workspace-table.html',
})
export class WorkspaceTable {
  readonly caption = input.required<string>();
  readonly columns = input.required<readonly EntityColumn[]>();
  readonly filterDefinitions = input<readonly EntityColumnFilterDefinition[]>([]);
  readonly records = input.required<readonly MasterDataRecord[]>();
  readonly totalRecords = input.required<number>();
  readonly pageSize = input.required<TablePageSize>();
  readonly pageIndex = input.required<number>();
  readonly pageCount = input.required<number>();
  readonly referenceKinds = input<EntityReferenceData['kinds']>({});
  readonly referenceTargets = input<EntityReferenceData['targets']>({});
  readonly referencePreviews = input<EntityReferenceData['previews']>({});
  readonly valueLabels = input<EntityReferenceData['labels']>({});
  readonly targetRecordId = input<string | null>(null);
  readonly columnFilters = input<EntityColumnFilters>({});
  readonly sort = input<EntitySortState | null>(null);
  readonly edit = output<MasterDataRecord>();
  readonly remove = output<MasterDataRecord>();
  readonly pageChange = output<number>();
  readonly pageSizeChange = output<TablePageSize>();
  readonly filterChange = output<{
    readonly key: string;
    readonly filter: EntityColumnFilter | null;
  }>();
  readonly sortChange = output<string>();
  protected readonly pageSizeOptions = tablePageSizeOptions;

  protected displayValue(record: MasterDataRecord, key: string): string {
    const rawValue = fieldDisplayValue(record, key);
    return this.valueLabels()[key]?.[rawValue] ?? rawValue;
  }

  protected recordActionLabel(record: MasterDataRecord): string {
    const make = record.fields['make'];
    const model = record.fields['model'];
    return typeof make === 'string' && typeof model === 'string'
      ? `${make} ${model}`.trim()
      : this.displayValue(record, this.columns()[0].key);
  }

  protected referenceTarget(
    record: MasterDataRecord,
    key: string,
  ): {
    readonly kind: EntityKind;
    readonly id: string;
    readonly preview: EntityReferencePreview;
  } | null {
    const id = record.fields[key];
    const kind = typeof id === 'string'
      ? this.referenceTargets()[key]?.[id] ?? this.referenceKinds()[key]
      : this.referenceKinds()[key];
    const preview = typeof id === 'string'
      ? this.referencePreviews()[key]?.[id]
      : undefined;
    return kind && typeof id === 'string' && this.valueLabels()[key]?.[id] && preview
      ? { kind, id, preview }
      : null;
  }

  protected sortDirection(key: string): 'ascending' | 'descending' | 'none' {
    const sort = this.sort();
    if (sort?.key !== key) {
      return 'none';
    }
    return sort.direction === 'asc' ? 'ascending' : 'descending';
  }

  protected sortButtonLabel(column: EntityColumn): string {
    const sort = this.sort();
    if (sort?.key === column.key && sort.direction === 'desc') {
      return `Remove sorting by ${column.label}`;
    }
    const nextDirection =
      sort?.key === column.key ? 'descending' : 'ascending';
    return `Sort by ${column.label}, ${nextDirection}`;
  }

  protected sortIndicator(key: string): string {
    const sort = this.sort();
    if (sort?.key !== key) {
      return '↕';
    }
    return sort.direction === 'asc' ? '↑' : '↓';
  }

  protected activeFilterCount(): number {
    return Object.values(this.columnFilters()).filter(isColumnFilterActive).length;
  }

  protected clearAllFilters(): void {
    for (const key of Object.keys(this.columnFilters())) {
      this.filterChange.emit({ key, filter: null });
    }
  }

  protected onPageSizeChange(event: Event): void {
    if (!(event.target instanceof HTMLSelectElement)) {
      return;
    }

    const selectedValue = event.target.value;
    const selectedSize = this.pageSizeOptions.find(
      (option) => String(option) === selectedValue,
    );
    if (selectedSize !== undefined) {
      this.pageSizeChange.emit(selectedSize);
    }
  }

  protected startRecord(): number {
    if (this.totalRecords() === 0) {
      return 0;
    }
    const pageSize = this.pageSize();
    if (pageSize === 'all') {
      return 1;
    }
    return this.pageIndex() * pageSize + 1;
  }

  protected endRecord(): number {
    if (this.totalRecords() === 0) {
      return 0;
    }
    return this.startRecord() + this.records().length - 1;
  }
}
