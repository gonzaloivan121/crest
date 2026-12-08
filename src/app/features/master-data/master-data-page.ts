import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { AuthService } from '../../auth/auth.service';
import { MASTER_DATA_REPOSITORY } from '../../data/master-data.store';
import {
  CrudAction,
  EntityReferenceData,
  EntityReferencePreview,
  EntityColumnFilter,
  EntityColumnFilters,
  EntityColumnFilterDefinition,
  EntitySortState,
  EntityValue,
  MasterDataRecord,
  RecordReferenceDetails,
  TablePageSize,
  entityDefinitions,
  findRecordReferences,
  getEntityRecordPreview,
  getEntityRecordLabel,
  getEntityReferenceData,
  getEntityColumnFilterDefinitions,
  getWorkspaceColumns,
  isColumnFilterActive,
  fieldDisplayValue,
  filterRecords,
  filterRecordsByColumns,
  isEntityKind,
  paginateRecords,
  sortRecords,
} from '../../domain/master-data';
import { DataToolbar } from '../../shared/data-toolbar/data-toolbar';
import { DeleteConfirmation } from '../../shared/delete-confirmation/delete-confirmation';
import { PageHeader } from '../../shared/page-header/page-header';
import { RecordEditor } from '../../shared/record-editor/record-editor';
import { WorkspaceTable } from '../../shared/workspace-table/workspace-table';
import { resolveColumns, SettingsService } from '../settings/settings.service';

@Component({
  imports: [
    DataToolbar,
    DeleteConfirmation,
    PageHeader,
    RecordEditor,
    WorkspaceTable,
  ],
  selector: 'app-master-data-page',
  templateUrl: './master-data-page.html',
})
export class MasterDataPage {
  private readonly route = inject(ActivatedRoute);
  private readonly repository = inject(MASTER_DATA_REPOSITORY);
  private readonly auth = inject(AuthService);
  private readonly document = inject(DOCUMENT);
  protected readonly settings = inject(SettingsService);
  private readonly routeParams = toSignal(this.route.paramMap, {
    initialValue: this.route.snapshot.paramMap,
  });

  protected readonly kind = computed(() => {
    const candidate = this.routeParams().get('entity');
    return isEntityKind(candidate) ? candidate : null;
  });
  protected readonly targetRecordId = computed(() => this.routeParams().get('recordId'));
  protected readonly definition = computed(() => {
    const kind = this.kind();
    return kind ? entityDefinitions[kind] : null;
  });
  protected readonly records = computed(() => {
    const kind = this.kind();
    return kind ? this.repository.list(kind) : [];
  });
  protected readonly validationData = computed(() => this.repository.snapshot());
  protected readonly searchFilteredRecords = computed(() =>
    filterRecords(this.records(), this.query(), this.settings.settings().dateZone, this.settings.settings().dateFormat),
  );
  protected readonly columnFilteredRecords = computed(() =>
    filterRecordsByColumns(
      this.searchFilteredRecords(),
      this.columnFilters(),
      this.referenceData().labels,
      this.settings.settings().dateZone,
      this.settings.settings().dateFormat,
    ),
  );
  protected readonly filteredRecords = computed(() =>
    sortRecords(
      this.columnFilteredRecords(),
      this.sort(),
      this.referenceData().labels,
    ),
  );
  protected readonly pageCount = computed(() => {
    const pageSize = this.pageSize();
    return pageSize === 'all'
      ? 1
      : Math.max(1, Math.ceil(this.filteredRecords().length / pageSize));
  });
  protected readonly safePageIndex = computed(() =>
    Math.min(this.pageIndex(), this.pageCount() - 1),
  );
  protected readonly pageRecords = computed(() =>
    paginateRecords(this.filteredRecords(), this.pageSize(), this.safePageIndex()),
  );
  protected readonly referenceData = computed<EntityReferenceData>(() => {
    const kind = this.kind();
    const definition = this.definition();
    if (!kind || !definition) {
      return { options: {}, labels: {}, kinds: {}, targets: {}, previews: {} };
    }

    const data = this.repository.snapshot();
    const referenceData = getEntityReferenceData(
      kind,
      definition,
      data,
      this.editingRecord()?.id,
      this.settings.settings().dateZone,
      this.settings.settings().dateFormat,
    );
    const previews = Object.fromEntries(
      Object.entries(referenceData.previews).map(([fieldKey, previewsById]) => [
        fieldKey,
        Object.fromEntries(
          Object.entries(previewsById).flatMap(([recordId, preview]) => {
            const referenceKind =
              referenceData.targets[fieldKey]?.[recordId] ??
              referenceData.kinds[fieldKey];
            return referenceKind && this.auth.hasPermission(referenceKind, 'Read')
              ? [[recordId, this.filterReferencePreview(preview)]]
              : [];
          }),
        ),
      ]),
    );
    return { ...referenceData, previews };
  });
  protected readonly columnFilterDefinitions = computed<readonly EntityColumnFilterDefinition[]>(() => {
    const definition = this.definition();
    return definition
      ? getEntityColumnFilterDefinitions(
          { ...definition, columns: this.columns() },
          this.referenceData(),
        )
      : [];
  });
  protected readonly columns = computed(() => {
    const definition = this.definition();
    const kind = this.kind();
    if (!definition || !kind) return [];
    const columns = getWorkspaceColumns(definition);
    const byKey = new Map(columns.map((column) => [column.key, column]));
    return resolveColumns(columns, this.settings.settings().columns[kind])
      .filter((column) => column.visible)
      .flatMap((column) => {
        const definition = byKey.get(column.key);
        return definition ? [definition] : [];
      });
  });
  protected readonly query = signal('');
  protected readonly columnFilters = signal<EntityColumnFilters>({});
  protected readonly sort = signal<EntitySortState | null>(null);
  protected readonly pageSize = signal<TablePageSize>(this.settings.settings().pageSize);
  protected readonly pageIndex = signal(0);
  protected readonly editorOpen = signal(false);
  protected readonly editingRecord = signal<MasterDataRecord | null>(null);
  protected readonly deleteTarget = signal<MasterDataRecord | null>(null);
  protected readonly deleteReferences = computed<readonly RecordReferenceDetails[]>(() => {
    const kind = this.kind();
    const target = this.deleteTarget();
    if (!kind || !target) {
      return [];
    }

    const data = this.repository.snapshot();
    return findRecordReferences(kind, target.id, data).map((reference) => {
      const record = data[reference.entityKind].find(
        (candidate) => candidate.id === reference.recordId,
      );
      if (!record) {
        throw new Error(
          `Referenced ${reference.entityKind} record is missing: ${reference.recordId}`,
        );
      }

      return {
        ...reference,
        recordLabel: this.auth.hasPermission(reference.entityKind, 'Read')
          ? reference.recordLabel
          : 'Restricted record',
        preview: this.auth.hasPermission(reference.entityKind, 'Read')
          ? this.filterReferencePreview(
              getEntityRecordPreview(reference.entityKind, record, data, new Set(), this.settings.settings().dateZone, this.settings.settings().dateFormat),
            )
          : { label: 'Restricted record', fields: [] },
      };
    });
  });
  protected readonly announcement = signal('');
  protected readonly fieldDisplayValue = fieldDisplayValue;

  protected recordLabel(record: MasterDataRecord): string {
    const kind = this.kind();
    return kind
      ? getEntityRecordLabel(kind, record, this.repository.snapshot())
      : record.id;
  }

  protected readonly recordLabelForTable = (record: MasterDataRecord): string => this.recordLabel(record);

  protected can(action: CrudAction): boolean {
    const kind = this.kind();
    return kind !== null && this.auth.hasPermission(kind, action);
  }

  private filterReferencePreview(preview: EntityReferencePreview): EntityReferencePreview {
    return {
      ...preview,
      fields: preview.fields.map((field) => {
        const reference = field.reference;
        if (!reference || !this.auth.hasPermission(reference.kind, 'Read')) {
          const { reference: _restrictedReference, ...visibleField } = field;
          return visibleField;
        }

        return {
          ...field,
          reference: {
            ...reference,
            preview: this.filterReferencePreview(reference.preview),
          },
        };
      }),
    };
  }

  constructor() {
    effect(() => {
      this.kind();
      const targetRecordId = this.targetRecordId();
      const targetPageIndex = untracked(() =>
        this.pageIndexForRecord(targetRecordId),
      );
      this.query.set('');
      this.columnFilters.set({});
      this.sort.set(null);
      this.pageIndex.set(targetPageIndex);
      this.editorOpen.set(false);
      this.editingRecord.set(null);
      this.deleteTarget.set(null);
      this.announcement.set('');
    });
  }

  protected openCreate(): void {
    if (!this.can('Create')) {
      return;
    }
    this.editingRecord.set(null);
    this.editorOpen.set(true);
    this.deleteTarget.set(null);
    this.announcement.set('');
  }

  protected updateQuery(query: string): void {
    this.query.set(query);
    this.pageIndex.set(0);
  }

  protected updateColumnFilter(change: {
    readonly key: string;
    readonly filter: EntityColumnFilter | null;
  }): void {
    const columnFilters = { ...this.columnFilters() };
    if (change.filter && isColumnFilterActive(change.filter)) {
      columnFilters[change.key] = change.filter;
    } else {
      delete columnFilters[change.key];
    }
    this.columnFilters.set(columnFilters);
    this.pageIndex.set(0);
  }

  protected updateSort(key: string): void {
    const currentSort = this.sort();
    if (currentSort?.key === key && currentSort.direction === 'desc') {
      this.sort.set(null);
      this.pageIndex.set(0);
      return;
    }

    this.sort.set({
      key,
      direction:
        currentSort?.key === key && currentSort.direction === 'asc' ? 'desc' : 'asc',
    });
    this.pageIndex.set(0);
  }

  protected updatePageSize(pageSize: TablePageSize): void {
    this.pageSize.set(pageSize);
    this.pageIndex.set(this.pageIndexForRecord(this.targetRecordId(), pageSize));
  }

  protected updatePageIndex(pageIndex: number): void {
    if (Number.isInteger(pageIndex) && pageIndex >= 0 && pageIndex < this.pageCount()) {
      this.pageIndex.set(pageIndex);
    }
  }

  protected openEdit(record: MasterDataRecord): void {
    if (!this.can('Update')) {
      return;
    }
    this.editingRecord.set(record);
    this.editorOpen.set(true);
    this.deleteTarget.set(null);
    this.announcement.set('');
  }

  protected closeEditor(): void {
    this.editorOpen.set(false);
  }

  protected saveRecord(fields: Readonly<Record<string, EntityValue>>): void {
    const kind = this.kind();
    const definition = this.definition();
    const record = this.editingRecord();
    if (!kind || !definition || !this.can(record ? 'Update' : 'Create')) {
      return;
    }

    if (record) {
      this.repository.update(kind, record.id, fields);
      this.announcement.set(`${definition.singularLabel} has been updated.`);
    } else {
      this.repository.create(kind, fields);
      this.announcement.set(`${definition.singularLabel} has been added.`);
    }
    this.editorOpen.set(false);
  }

  protected confirmDelete(): void {
    const kind = this.kind();
    const record = this.deleteTarget();
    const definition = this.definition();
    if (
      !kind ||
      !record ||
      !definition ||
      !this.can('Delete') ||
      this.deleteReferences().length > 0
    ) {
      return;
    }

    this.document.getElementById('page-title')?.focus();
    this.repository.remove(kind, record.id);
    this.announcement.set(`${definition.singularLabel} has been deleted.`);
    this.deleteTarget.set(null);
  }

  private pageIndexForRecord(recordId: string | null, pageSize = this.pageSize()): number {
    if (!recordId || pageSize === 'all') {
      return 0;
    }

    const recordIndex = this.records().findIndex((record) => record.id === recordId);
    return recordIndex < 0 ? 0 : Math.floor(recordIndex / pageSize);
  }
}
