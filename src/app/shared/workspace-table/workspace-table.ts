import { Component, computed, input, linkedSignal, output } from '@angular/core';
import {
  EntityColumn,
  DateZone,
  DateFormat,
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
  displayRecordValue,
  isColumnFilterActive,
  isTimestampField,
  packageStatuses,
  recordStatuses,
  splitReferenceIds,
  tagStatuses,
  transportStatuses,
} from '../../domain/master-data';
import { Badge, BadgeTone } from '../badge/badge';
import { ColumnFilter } from '../column-filter/column-filter';
import { ReferenceLink } from '../reference-link/reference-link';
import { idsBetween } from './selection-range';

@Component({
  imports: [Badge, ColumnFilter, ReferenceLink],
  selector: 'app-workspace-table',
  templateUrl: './workspace-table.html',
})
export class WorkspaceTable {
  readonly caption = input.required<string>();
  readonly columns = input.required<readonly EntityColumn[]>();
  readonly recordLabel = input<(record: MasterDataRecord) => string>();
  readonly compactRows = input(false);
  readonly stripedRows = input(true);
  readonly filtersOpen = input(false);
  protected readonly filtersExpanded = linkedSignal(() => this.filtersOpen());
  readonly dateZone = input<DateZone>('local');
  readonly dateFormat = input<DateFormat>('medium');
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
  readonly canUpdate = input(true);
  readonly canDelete = input(true);
  readonly selectable = input(false);
  readonly selectedIds = input<ReadonlySet<string>>(new Set());
  readonly selectionToggle = output<{ readonly id: string; readonly selected: boolean }>();
  readonly selectionRangeChange = output<{
    readonly ids: readonly string[];
    readonly selected: boolean;
  }>();
  readonly pageSelectionChange = output<boolean>();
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
  protected readonly isTimestampField = isTimestampField;

  protected readonly pageSelectedCount = computed(
    () => this.records().filter((record) => this.selectedIds().has(record.id)).length,
  );
  protected readonly allPageSelected = computed(
    () => this.records().length > 0 && this.pageSelectedCount() === this.records().length,
  );
  protected readonly somePageSelected = computed(
    () => this.pageSelectedCount() > 0 && !this.allPageSelected(),
  );

  private anchorId: string | null = null;

  protected rowClasses(record: MasterDataRecord): string {
    const base = 'border-t border-[#edf0ed] transition-colors motion-reduce:transition-none';
    if (record.id === this.targetRecordId()) {
      return `${base} bg-[#f0f8f2] odd:bg-[#f0f8f2]`;
    }
    return this.selectedIds().has(record.id)
      ? `${base} bg-[#e6f2ea] odd:bg-[#e6f2ea] hover:bg-[#dcece2]`
      : `${base} bg-white hover:bg-[#edf5ef]${this.stripedRows() ? ' odd:bg-[#fdfefd] odd:hover:bg-[#edf5ef]' : ''}`;
  }

  protected onRowSelection(record: MasterDataRecord, event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) {
      return;
    }

    const selected = event.target.checked;
    const anchorId = this.anchorId;
    this.anchorId = record.id;
    if (event instanceof MouseEvent && event.shiftKey && anchorId && anchorId !== record.id) {
      const ids = idsBetween(
        this.records().map((candidate) => candidate.id),
        anchorId,
        record.id,
      );
      this.selectionRangeChange.emit({ ids, selected });
      return;
    }
    this.selectionToggle.emit({ id: record.id, selected });
  }

  protected onPageSelection(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.pageSelectionChange.emit(event.target.checked);
    }
  }

  protected statusTone(status: string): BadgeTone {
    switch (status) {
      case recordStatuses.active:
      case tagStatuses.available:
      case transportStatuses.completed:
        return 'success';
      case recordStatuses.inactive:
      case transportStatuses.cancelled:
        return 'error';
      case packageStatuses.onHold:
        return 'warning';
      case tagStatuses.assigned:
      case transportStatuses.scheduled:
      case transportStatuses.inProgress:
        return 'info';
      default:
        return 'neutral';
    }
  }

  protected displayValue(record: MasterDataRecord, key: string): string {
    return displayRecordValue(record, key, this.valueLabels(), this.dateZone(), this.dateFormat());
  }

  protected recordActionLabel(record: MasterDataRecord): string {
    const recordLabel = this.recordLabel();
    if (recordLabel) return recordLabel(record);
    const make = record.fields['make'];
    const model = record.fields['model'];
    if (typeof make === 'string' && typeof model === 'string') {
      return `${make} ${model}`.trim();
    }

    const labelColumn = this.columns().find((column) => column.key !== 'id')
      ?? this.columns()[0];
    return labelColumn ? this.displayValue(record, labelColumn.key) : record.id;
  }

  protected referenceLinksFor(
    record: MasterDataRecord,
    key: string,
  ): readonly {
    readonly kind: EntityKind;
    readonly id: string;
    readonly preview: EntityReferencePreview;
  }[] {
    const rawValue = record.fields[key];
    if (typeof rawValue !== 'string' || rawValue === '') {
      return [];
    }

    return splitReferenceIds(rawValue).flatMap((id) => {
      const kind = this.referenceTargets()[key]?.[id] ?? this.referenceKinds()[key];
      const preview = this.referencePreviews()[key]?.[id];
      return kind && this.valueLabels()[key]?.[id] && preview
        ? [{ kind, id, preview }]
        : [];
    });
  }

  protected referenceDescriptionId(record: MasterDataRecord, key: string, index: number): string {
    const baseId = `reference-preview-${record.id}-${key}`;
    return index === 0 ? baseId : `${baseId}-${index}`;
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
