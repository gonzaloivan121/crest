import {
  Component,
  computed,
  effect,
  inject,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../../core/services/auth-service/auth.service';
import { MASTER_DATA_REPOSITORY } from '../../../../core/services/master-data-store/master-data.store';
import {
  CrudAction,
  EntityReferenceData,
  EntityReferencePreview,
  EntityKind,
  EntityColumnFilter,
  EntityColumnFilters,
  EntityColumnFilterDefinition,
  EntityDefinition,
  EntitySortState,
  EntityValue,
  MasterDataRecord,
  RecordReferenceDetails,
  RecordStatus,
  TablePageSize,
  entityDefinitions,
  findRecordReferences,
  getEntityRecordPreview,
  getEntityRecordLabel,
  getEntityReferenceData,
  getEntityColumnFilterDefinitions,
  getWorkspaceColumns,
  displayRecordValue,
  isColumnFilterActive,
  isPackageFinishable,
  fieldDisplayValue,
  filterRecords,
  filterRecordsByColumns,
  isEntityKind,
  paginateRecords,
  recordStatuses,
  sortRecords,
  supportsRecordStatus,
  transportStatuses,
} from '../../../../domain/master-data';
import { DataToolbar } from '../../../../shared/components/data-toolbar/data-toolbar';
import { HarvestEntry, isHarvestable } from '../../../../domain/harvest';
import {
  TransportEntry,
  canTransitionTransportStatus,
  isTransportable,
} from '../../../../domain/transport';
import { HarvestDialog } from '../harvest-dialog/harvest-dialog';
import { TransportDialog } from '../transport-dialog/transport-dialog';
import { TransportStatusConfirmation } from '../transport-status-confirmation/transport-status-confirmation';
import { PackageFinishConfirmation } from '../package-finish-confirmation/package-finish-confirmation';
import { StatusConfirmation } from '../status-confirmation/status-confirmation';
import { BatchActions } from '../../../../shared/components/batch-actions/batch-actions';
import {
  ExportFormat,
  RecordExporter,
  buildExportTable,
} from '../../../../shared/services/record-exporter/record-export';
import { DeleteConfirmation } from '../../../../shared/components/delete-confirmation/delete-confirmation';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { RecordEditor } from '../../../../shared/components/record-editor/record-editor';
import { WorkspaceTable } from '../../../../shared/components/workspace-table/workspace-table';
import { RecordReference } from '../../../../shared/components/record-reference-list/record-reference-list';
import {
  resolveColumns,
  SettingsService,
} from '../../../settings/services/settings-service/settings.service';
import { FilterPreset } from '../../../settings/services/filter-presets-service/filter-presets.service';
import { TableFilterPresets } from '../table-filter-presets/table-filter-presets';

interface CreatedRecordNotice {
  readonly prefix: string;
  readonly suffix: string;
  readonly records: readonly {
    readonly kind: EntityKind;
    readonly id: string;
    readonly label: string;
  }[];
}

@Component({
  imports: [
    BatchActions,
    DataToolbar,
    DeleteConfirmation,
    HarvestDialog,
    TransportDialog,
    TransportStatusConfirmation,
    PackageFinishConfirmation,
    StatusConfirmation,
    PageHeader,
    RecordEditor,
    WorkspaceTable,
    TableFilterPresets,
  ],
  selector: 'app-master-data-page',
  templateUrl: './master-data-page.html',
})
export class MasterDataPage {
  private readonly route = inject(ActivatedRoute);
  protected readonly router = inject(Router);
  private readonly repository = inject(MASTER_DATA_REPOSITORY);
  private readonly auth = inject(AuthService);
  private readonly document = inject(DOCUMENT);
  protected readonly settings = inject(SettingsService);
  private readonly exporter = inject(RecordExporter);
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
    filterRecords(
      this.records(),
      this.query(),
      this.settings.settings().dateZone,
      this.settings.settings().dateFormat,
    ),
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
    sortRecords(this.columnFilteredRecords(), this.sort(), this.referenceData().labels),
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
              referenceData.targets[fieldKey]?.[recordId] ?? referenceData.kinds[fieldKey];
            return referenceKind && this.auth.hasPermission(referenceKind, 'Read')
              ? [[recordId, this.filterReferencePreview(preview)]]
              : [];
          }),
        ),
      ]),
    );
    return { ...referenceData, previews };
  });
  protected readonly columnFilterDefinitions = computed<readonly EntityColumnFilterDefinition[]>(
    () => {
      const definition = this.definition();
      const visibleColumns = this.columns();
      return definition
        ? getEntityColumnFilterDefinitions(
            {
              ...definition,
              columns: [
                ...visibleColumns,
                ...getWorkspaceColumns(definition).filter(
                  (column) =>
                    !visibleColumns.some((visible) => visible.key === column.key) &&
                    !!this.columnFilters()[column.key],
                ),
              ],
            },
            this.referenceData(),
          )
        : [];
    },
  );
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
  protected readonly editorDefinition = computed<EntityDefinition | null>(() => {
    const definition = this.definition();
    const record = this.editingRecord();
    if (!definition || !record || !this.isCurrentEmployee(record)) return definition;
    return {
      ...definition,
      validate: (fields, data, id) =>
        fields['status'] === recordStatuses.inactive
          ? 'You cannot deactivate your own profile.'
          : (definition.validate?.(fields, data, id) ?? null),
    };
  });
  protected readonly deleteTarget = signal<MasterDataRecord | null>(null);
  protected readonly deleteReferences = computed<readonly RecordReferenceDetails[]>(() => {
    const target = this.deleteTarget();
    return target ? this.blockingReferences([target.id]) : [];
  });
  protected readonly selectedIds = signal<ReadonlySet<string>>(new Set());
  protected readonly selectedRecords = computed(() =>
    this.filteredRecords().filter((record) => this.selectedIds().has(record.id)),
  );
  protected readonly showStatusActions = computed(() => {
    const definition = this.definition();
    return !!definition && supportsRecordStatus(definition) && this.can('Update');
  });
  protected readonly canActivate = computed(() =>
    this.selectedRecords().some((record) => record.fields['status'] === recordStatuses.inactive),
  );
  protected readonly canDeactivate = computed(() =>
    this.selectedRecords().some(
      (record) =>
        record.fields['status'] === recordStatuses.active && !this.isCurrentEmployee(record),
    ),
  );
  protected readonly selfSelected = computed(() =>
    this.selectedRecords().some((record) => this.isCurrentEmployee(record)),
  );
  protected readonly pendingStatusAction = signal<{
    readonly kind: EntityKind;
    readonly records: readonly MasterDataRecord[];
    readonly status: RecordStatus;
    readonly skippedSelf: boolean;
  } | null>(null);
  protected readonly statusActionReferences = computed(() => {
    const action = this.pendingStatusAction();
    return action ? this.recordReferences(action.kind, action.records) : [];
  });
  protected readonly batchDeleteOpen = signal(false);
  protected readonly harvestOpen = signal(false);
  protected readonly canHarvest = computed(
    () =>
      this.kind() === 'plants' &&
      this.auth.hasPermission('plants', 'Update') &&
      this.auth.hasPermission('packages', 'Create') &&
      this.auth.hasPermission('harvests', 'Create') &&
      this.selectedRecords().length > 0 &&
      this.selectedRecords().every(isHarvestable),
  );
  protected readonly transportOpen = signal(false);
  protected readonly canTransport = computed(
    () =>
      this.kind() === 'packages' &&
      this.auth.hasPermission('transports', 'Create') &&
      this.auth.hasPermission('packages', 'Update') &&
      this.selectedRecords().length > 0 &&
      this.selectedRecords().every(isTransportable),
  );
  protected readonly canManageTransport = computed(
    () =>
      this.kind() === 'transports' &&
      this.auth.hasPermission('transports', 'Update') &&
      this.auth.hasPermission('packages', 'Update'),
  );
  protected readonly pendingPackageFinish = signal<readonly MasterDataRecord[] | null>(null);
  protected readonly packageFinishReferences = computed(() =>
    this.recordReferences('packages', this.pendingPackageFinish() ?? []),
  );
  protected readonly canFinishPackages = computed(
    () =>
      this.kind() === 'packages' &&
      this.can('Update') &&
      this.selectedRecords().length > 0 &&
      this.selectedRecords().every(isPackageFinishable),
  );
  protected readonly pendingTransportAction = signal<{
    readonly records: readonly MasterDataRecord[];
    readonly status:
      | typeof transportStatuses.inProgress
      | typeof transportStatuses.completed
      | typeof transportStatuses.cancelled;
  } | null>(null);
  protected readonly transportActionReferences = computed(() =>
    this.recordReferences('transports', this.pendingTransportAction()?.records ?? []),
  );
  protected readonly selectedActionReferences = computed(() => {
    const kind = this.kind();
    return kind && (this.harvestOpen() || this.transportOpen() || this.batchDeleteOpen())
      ? this.recordReferences(kind, this.selectedRecords())
      : [];
  });
  protected readonly deleteTargetReferences = computed(() => {
    const kind = this.kind();
    const target = this.deleteTarget();
    return kind && target ? this.recordReferences(kind, [target]) : [];
  });
  protected readonly canCompleteTransports = computed(
    () =>
      this.canManageTransport() &&
      this.selectedRecords().length > 0 &&
      this.selectedRecords().every(
        (record) => record.fields['status'] === transportStatuses.inProgress,
      ),
  );
  protected readonly canStartTransports = computed(
    () =>
      this.canManageTransport() &&
      this.selectedRecords().length > 0 &&
      this.selectedRecords().every(
        (record) => record.fields['status'] === transportStatuses.scheduled,
      ),
  );
  protected readonly canCancelTransports = computed(
    () =>
      this.canManageTransport() &&
      this.selectedRecords().length > 0 &&
      this.selectedRecords().every(
        (record) =>
          record.fields['status'] === transportStatuses.scheduled ||
          record.fields['status'] === transportStatuses.inProgress,
      ),
  );
  // Keep the last non-empty values so the toolbar content stays stable while it collapses.
  protected readonly batchVisible = computed(() => this.selectedRecords().length > 0);
  protected readonly batchCount = linkedSignal<number, number>({
    source: () => this.selectedRecords().length,
    computation: (count, previous) => (count > 0 ? count : (previous?.value ?? 0)),
  });
  protected readonly batchCanHarvest = linkedSignal<boolean, boolean>({
    source: () => this.canHarvest(),
    computation: (value, previous) => (this.batchVisible() ? value : (previous?.value ?? false)),
  });
  protected readonly batchCanTransport = linkedSignal<boolean, boolean>({
    source: () => this.canTransport(),
    computation: (value, previous) => (this.batchVisible() ? value : (previous?.value ?? false)),
  });
  protected readonly batchCanFinishPackages = linkedSignal<boolean, boolean>({
    source: () => this.canFinishPackages(),
    computation: (value, previous) => (this.batchVisible() ? value : (previous?.value ?? false)),
  });
  protected readonly batchCanCompleteTransports = linkedSignal<boolean, boolean>({
    source: () => this.canCompleteTransports(),
    computation: (value, previous) => (this.batchVisible() ? value : (previous?.value ?? false)),
  });
  protected readonly batchCanStartTransports = linkedSignal<boolean, boolean>({
    source: () => this.canStartTransports(),
    computation: (value, previous) => (this.batchVisible() ? value : (previous?.value ?? false)),
  });
  protected readonly batchCanCancelTransports = linkedSignal<boolean, boolean>({
    source: () => this.canCancelTransports(),
    computation: (value, previous) => (this.batchVisible() ? value : (previous?.value ?? false)),
  });
  protected readonly batchDeleteReferences = computed<readonly RecordReferenceDetails[]>(() =>
    this.batchDeleteOpen()
      ? this.blockingReferences(this.selectedRecords().map((record) => record.id))
      : [],
  );
  protected readonly batchDeleteName = computed(() => {
    const count = this.selectedRecords().length;
    const definition = this.definition();
    return definition
      ? `${count} ${(count === 1 ? definition.singularLabel : definition.label).toLowerCase()}`
      : String(count);
  });
  protected readonly announcement = signal<string | CreatedRecordNotice>('');
  protected readonly fieldDisplayValue = fieldDisplayValue;

  private announceCreated(
    prefix: string,
    suffix: string,
    records: readonly { readonly kind: EntityKind; readonly record: MasterDataRecord }[],
  ): void {
    const data = this.repository.snapshot();
    this.announcement.set({
      prefix,
      suffix,
      records: records.map(({ kind, record }) => ({
        kind,
        id: record.id,
        label: getEntityRecordLabel(kind, record, data) || record.id,
      })),
    });
  }

  protected canReadCreated(kind: EntityKind): boolean {
    return this.auth.hasPermission(kind, 'Read');
  }

  protected async navigateToCreated(
    event: MouseEvent,
    kind: EntityKind,
    id: string,
  ): Promise<void> {
    if (
      event.button === 0 &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.shiftKey &&
      !event.altKey
    ) {
      event.preventDefault();
      const target = this.router.createUrlTree(['/workspace', kind, id]);
      if (await this.router.navigateByUrl(target)) {
        setTimeout(() => {
          if (this.router.url === this.router.serializeUrl(target)) {
            this.document.getElementById('page-title')?.focus();
          }
        });
      }
    }
  }

  private recordReferences(
    kind: EntityKind,
    records: readonly MasterDataRecord[],
  ): readonly RecordReference[] {
    const data = this.repository.snapshot();
    const { dateZone, dateFormat } = this.settings.settings();
    return records.map((record) => ({
      id: record.id,
      preview: this.filterReferencePreview(
        getEntityRecordPreview(kind, record, data, new Set(), dateZone, dateFormat),
      ),
    }));
  }

  private blockingReferences(ids: readonly string[]): readonly RecordReferenceDetails[] {
    const kind = this.kind();
    if (!kind || ids.length === 0) {
      return [];
    }

    const removed = new Set(ids);
    const data = this.repository.snapshot();
    const seen = new Set<string>();
    return ids
      .flatMap((id) => findRecordReferences(kind, id, data))
      .filter((reference) => !(reference.entityKind === kind && removed.has(reference.recordId)))
      .filter((reference) => {
        const key = `${reference.entityKind}|${reference.recordId}|${reference.fieldLabel}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map((reference) => {
        const record = data[reference.entityKind].find(
          (candidate) => candidate.id === reference.recordId,
        );
        if (!record) {
          throw new Error(
            `Referenced ${reference.entityKind} record is missing: ${reference.recordId}`,
          );
        }

        const readable = this.auth.hasPermission(reference.entityKind, 'Read');
        return {
          ...reference,
          recordLabel: readable ? reference.recordLabel : 'Restricted record',
          preview: readable
            ? this.filterReferencePreview(
                getEntityRecordPreview(
                  reference.entityKind,
                  record,
                  data,
                  new Set(),
                  this.settings.settings().dateZone,
                  this.settings.settings().dateFormat,
                ),
              )
            : { label: 'Restricted record', fields: [] },
        };
      });
  }

  protected recordLabel(record: MasterDataRecord): string {
    const kind = this.kind();
    return kind ? getEntityRecordLabel(kind, record, this.repository.snapshot()) : record.id;
  }

  protected readonly recordLabelForTable = (record: MasterDataRecord): string =>
    this.recordLabel(record);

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
      const targetPageIndex = untracked(() => this.pageIndexForRecord(targetRecordId));
      this.query.set('');
      this.columnFilters.set({});
      this.sort.set(null);
      this.pageIndex.set(targetPageIndex);
      this.editorOpen.set(false);
      this.editingRecord.set(null);
      this.deleteTarget.set(null);
      this.batchDeleteOpen.set(false);
      this.harvestOpen.set(false);
      this.transportOpen.set(false);
      this.pendingTransportAction.set(null);
      this.pendingPackageFinish.set(null);
      this.pendingStatusAction.set(null);
      this.selectedIds.set(new Set());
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

  protected applyPreset(preset: FilterPreset): void {
    if (preset.kind !== this.kind()) return;
    this.query.set(preset.query);
    this.columnFilters.set(preset.filters);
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
      direction: currentSort?.key === key && currentSort.direction === 'asc' ? 'desc' : 'asc',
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

    if (record && this.isCurrentEmployee(record) && fields['status'] === recordStatuses.inactive) {
      this.editorOpen.set(false);
      this.announcement.set('You cannot deactivate your own profile.');
      return;
    }

    if (record) {
      this.repository.update(kind, record.id, fields);
      this.announcement.set(`${definition.singularLabel} has been updated.`);
    } else {
      const created = this.repository.create(kind, fields);
      this.announceCreated(`${definition.singularLabel} `, ' has been added.', [
        { kind, record: created },
      ]);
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
    this.deselect([record.id]);
  }

  protected toggleSelection(change: { readonly id: string; readonly selected: boolean }): void {
    const next = new Set(this.selectedIds());
    if (change.selected) {
      next.add(change.id);
    } else {
      next.delete(change.id);
    }
    this.selectedIds.set(next);
  }

  protected toggleRangeSelection(change: {
    readonly ids: readonly string[];
    readonly selected: boolean;
  }): void {
    const next = new Set(this.selectedIds());
    for (const id of change.ids) {
      if (change.selected) {
        next.add(id);
      } else {
        next.delete(id);
      }
    }
    this.selectedIds.set(next);
  }

  protected togglePageSelection(selected: boolean): void {
    const next = new Set(this.selectedIds());
    for (const record of this.pageRecords()) {
      if (selected) {
        next.add(record.id);
      } else {
        next.delete(record.id);
      }
    }
    this.selectedIds.set(next);
  }

  protected clearSelection(): void {
    this.selectedIds.set(new Set());
  }

  protected openStatusAction(status: RecordStatus): void {
    const kind = this.kind();
    if (!kind || !this.showStatusActions()) return;
    const expected =
      status === recordStatuses.active ? recordStatuses.inactive : recordStatuses.active;
    const records = this.selectedRecords().filter(
      (record) =>
        record.fields['status'] === expected &&
        (status !== recordStatuses.inactive || !this.isCurrentEmployee(record)),
    );
    if (records.length === 0) return;
    this.announcement.set('');
    this.pendingStatusAction.set({
      kind,
      records,
      status,
      skippedSelf: status === recordStatuses.inactive && this.selfSelected(),
    });
  }

  protected confirmStatusAction(): void {
    const action = this.pendingStatusAction();
    this.pendingStatusAction.set(null);
    this.document.getElementById('page-title')?.focus();
    const definition = this.definition();
    if (!action || !definition || this.kind() !== action.kind) return;
    if (!this.showStatusActions()) {
      this.announcement.set('You no longer have permission to change these records.');
      return;
    }
    const expected =
      action.status === recordStatuses.active ? recordStatuses.inactive : recordStatuses.active;
    const current = this.repository.list(action.kind);
    if (
      action.records.some(
        (record) =>
          (action.status === recordStatuses.inactive && this.isCurrentEmployee(record)) ||
          !current.some((item) => item.id === record.id && item.fields['status'] === expected),
      )
    ) {
      this.announcement.set('The record status has changed. Refresh and try again.');
      return;
    }
    const ids = action.records.map((record) => record.id);
    this.repository.updateRecordStatuses(action.kind, ids, action.status);
    this.deselect(ids);
    const label = (ids.length === 1 ? definition.singularLabel : definition.label).toLowerCase();
    this.announcement.set(
      `${ids.length} ${label} ${action.status === recordStatuses.active ? 'activated' : 'deactivated'}.`,
    );
  }

  private isCurrentEmployee(record: MasterDataRecord): boolean {
    return this.kind() === 'employees' && record.id === this.auth.employee()?.id;
  }

  protected readonly recordStatuses = recordStatuses;

  protected exportSelected(format: ExportFormat): void {
    const definition = this.definition();
    const records = this.selectedRecords();
    if (!definition || records.length === 0) {
      return;
    }

    const { labels } = this.referenceData();
    const { dateZone, dateFormat } = this.settings.settings();
    const fileName = this.exporter.export(
      format,
      definition.label,
      buildExportTable(this.columns(), records, (record, key) =>
        displayRecordValue(record, key, labels, dateZone, dateFormat),
      ),
    );
    this.announcement.set(
      `Exported ${records.length} ${records.length === 1 ? 'row' : 'rows'} to ${fileName}.`,
    );
  }

  protected openHarvest(): void {
    if (this.canHarvest()) {
      this.deleteTarget.set(null);
      this.editorOpen.set(false);
      this.batchDeleteOpen.set(false);
      this.announcement.set('');
      this.harvestOpen.set(true);
    }
  }

  protected confirmHarvest(entries: readonly HarvestEntry[]): void {
    this.harvestOpen.set(false);
    if (!this.canHarvest()) {
      return;
    }

    const harvests = this.repository.harvest(entries);
    const packages = this.repository.list('packages');
    const created = harvests.flatMap((harvest) => {
      const harvestedPackage = packages.find((record) => record.id === harvest.fields['packageId']);
      if (!harvestedPackage)
        throw new Error(`Created package is missing for harvest: ${harvest.id}`);
      return [
        { kind: 'packages' as const, record: harvestedPackage },
        { kind: 'harvests' as const, record: harvest },
      ];
    });
    this.announceCreated(
      `${harvests.length} ${harvests.length === 1 ? 'plant' : 'plants'} harvested into ${harvests.length === 1 ? 'a package' : 'packages'}. Created: `,
      '.',
      created,
    );
    this.deselect(entries.map((entry) => entry.plantId));
  }

  protected openTransport(): void {
    if (this.canTransport()) {
      this.deleteTarget.set(null);
      this.editorOpen.set(false);
      this.batchDeleteOpen.set(false);
      this.announcement.set('');
      this.transportOpen.set(true);
    }
  }

  protected confirmTransport(entry: TransportEntry): void {
    this.transportOpen.set(false);
    if (!this.canTransport()) {
      return;
    }

    const { packageIds, ...fields } = entry;
    const transport = this.repository.create('transports', {
      ...fields,
      packageIds: packageIds.join(','),
      status: transportStatuses.scheduled,
    });
    this.announceCreated(
      'Transport ',
      ` created for ${packageIds.length} ${packageIds.length === 1 ? 'package' : 'packages'}.`,
      [{ kind: 'transports', record: transport }],
    );
    this.deselect(packageIds);
  }

  protected openFinishPackages(records: readonly MasterDataRecord[]): void {
    if (
      this.kind() !== 'packages' ||
      !this.can('Update') ||
      records.length === 0 ||
      !records.every(isPackageFinishable)
    )
      return;
    this.announcement.set('');
    this.pendingPackageFinish.set([...records]);
  }

  protected confirmFinishPackages(): void {
    const records = this.pendingPackageFinish();
    this.pendingPackageFinish.set(null);
    this.document.getElementById('page-title')?.focus();
    if (!records || this.kind() !== 'packages' || !this.can('Update')) return;
    const current = this.repository.list('packages');
    const ids = records.map((record) => record.id);
    if (
      ids.some((id) => !current.some((record) => record.id === id && isPackageFinishable(record)))
    ) {
      this.announcement.set('The package details have changed. Refresh and try again.');
      return;
    }
    this.repository.finishPackages(ids);
    this.announcement.set(
      ids.length === 1
        ? `Package ${this.recordLabel(records[0])} finished.`
        : `${ids.length} packages finished.`,
    );
    this.deselect(ids);
  }

  protected openTransportAction(
    records: readonly MasterDataRecord[],
    status:
      | typeof transportStatuses.inProgress
      | typeof transportStatuses.completed
      | typeof transportStatuses.cancelled,
  ): void {
    if (
      !this.canManageTransport() ||
      records.length === 0 ||
      records.some((record) => !canTransitionTransportStatus(record.fields['status'], status))
    )
      return;
    this.announcement.set('');
    this.pendingTransportAction.set({ records: [...records], status });
  }

  protected confirmTransportAction(): void {
    const action = this.pendingTransportAction();
    this.pendingTransportAction.set(null);
    this.document.getElementById('page-title')?.focus();
    if (action) this.changeTransportStatus(action.records, action.status);
  }

  private changeTransportStatus(
    records: readonly MasterDataRecord[],
    status:
      | typeof transportStatuses.inProgress
      | typeof transportStatuses.completed
      | typeof transportStatuses.cancelled,
  ): void {
    if (!this.canManageTransport() || records.length === 0) return;
    const current = this.repository.list('transports');
    const ids = records.map((record) => record.id);
    if (
      ids.some(
        (id) =>
          !current.some(
            (record) =>
              record.id === id && canTransitionTransportStatus(record.fields['status'], status),
          ),
      )
    ) {
      this.announcement.set('The transport status has changed. Refresh and try again.');
      return;
    }
    this.document.getElementById('page-title')?.focus();
    this.repository.transitionTransports(ids, status);
    this.announcement.set(
      ids.length === 1
        ? `Transport ${this.recordLabel(records[0])} ${status.toLowerCase()}.`
        : `${ids.length} transports ${status.toLowerCase()}.`,
    );
    this.deselect(ids);
  }

  protected readonly transportStatuses = transportStatuses;

  protected openBatchDelete(): void {
    if (this.can('Delete') && this.selectedRecords().length > 0) {
      this.deleteTarget.set(null);
      this.editorOpen.set(false);
      this.announcement.set('');
      this.batchDeleteOpen.set(true);
    }
  }

  protected confirmBatchDelete(): void {
    const kind = this.kind();
    const definition = this.definition();
    const ids = this.selectedRecords().map((record) => record.id);
    if (
      !kind ||
      !definition ||
      ids.length === 0 ||
      !this.can('Delete') ||
      this.batchDeleteReferences().length > 0
    ) {
      return;
    }

    this.document.getElementById('page-title')?.focus();
    for (const id of ids) {
      this.repository.remove(kind, id);
    }
    this.announcement.set(
      `${ids.length} ${(ids.length === 1 ? definition.singularLabel : definition.label).toLowerCase()} deleted.`,
    );
    this.batchDeleteOpen.set(false);
    this.deselect(ids);
  }

  private deselect(ids: readonly string[]): void {
    const next = new Set(this.selectedIds());
    ids.forEach((id) => next.delete(id));
    this.selectedIds.set(next);
  }

  private pageIndexForRecord(recordId: string | null, pageSize = this.pageSize()): number {
    if (!recordId || pageSize === 'all') {
      return 0;
    }

    const recordIndex = this.records().findIndex((record) => record.id === recordId);
    return recordIndex < 0 ? 0 : Math.floor(recordIndex / pageSize);
  }
}
