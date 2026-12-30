import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { AppIconName } from '../../../app.icons';
import {
  EntityColumn,
  DateZone,
  DateFormat,
  EntityColumnFilter,
  EntityColumnFilterDefinition,
  EntityColumnFilters,
  EntityReferenceData,
  EntitySortState,
  MasterDataRecord,
  TablePageSize,
  isColumnFilterActive,
} from '../../../domain/master-data';
import { Badge } from '../badge/badge';
import { ColumnFilter } from '../column-filter/column-filter';
import { WorkspaceTablePagination } from '../workspace-table-pagination/workspace-table-pagination';
import { WorkspaceTableRow } from '../workspace-table-row/workspace-table-row';
import { idsBetween } from '../../workspace-table/selection-range';

@Component({
  imports: [Badge, ColumnFilter, NgIcon, WorkspaceTablePagination, WorkspaceTableRow],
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
  readonly transportActions = input(false);
  readonly packageActions = input(false);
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
  readonly completeTransport = output<MasterDataRecord>();
  readonly startTransport = output<MasterDataRecord>();
  readonly cancelTransport = output<MasterDataRecord>();
  readonly finishPackage = output<MasterDataRecord>();
  readonly pageChange = output<number>();
  readonly pageSizeChange = output<TablePageSize>();
  readonly filterChange = output<{
    readonly key: string;
    readonly filter: EntityColumnFilter | null;
  }>();
  readonly sortChange = output<string>();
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
    const nextDirection = sort?.key === column.key ? 'descending' : 'ascending';
    return `Sort by ${column.label}, ${nextDirection}`;
  }

  protected sortIndicator(key: string): AppIconName {
    const sort = this.sort();
    if (sort?.key !== key) {
      return 'lucideArrowUpDown';
    }
    return sort.direction === 'asc' ? 'lucideArrowUp' : 'lucideArrowDown';
  }

  protected activeFilterCount(): number {
    return Object.values(this.columnFilters()).filter(isColumnFilterActive).length;
  }

  protected clearAllFilters(): void {
    for (const key of Object.keys(this.columnFilters())) {
      this.filterChange.emit({ key, filter: null });
    }
  }
}
