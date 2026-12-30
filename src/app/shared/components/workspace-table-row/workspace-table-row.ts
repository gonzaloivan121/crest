import { CurrencyPipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import {
  DateFormat,
  DateZone,
  EntityColumn,
  EntityKind,
  EntityReferenceData,
  EntityReferencePreview,
  MasterDataRecord,
  displayRecordValue,
  isTimestampField,
  packageStatuses,
  recordStatuses,
  splitReferenceIds,
  tagStatuses,
  transportStatuses,
  transportTypes,
} from '../../../domain/master-data';
import { Badge, BadgeTone } from '../badge/badge';
import { WorkspaceTableActions } from '../workspace-table-actions/workspace-table-actions';
import { WorkspaceTableReferenceLinks } from '../workspace-table-reference-links/workspace-table-reference-links';

const statusTones: Readonly<Record<string, BadgeTone>> = {
  [recordStatuses.active]: 'success',
  [tagStatuses.available]: 'success',
  [transportStatuses.completed]: 'success',
  [recordStatuses.inactive]: 'error',
  [transportStatuses.cancelled]: 'error',
  [packageStatuses.onHold]: 'warning',
  [tagStatuses.assigned]: 'info',
  [packageStatuses.transported]: 'info',
  [packageStatuses.transporting]: 'info',
  [transportStatuses.scheduled]: 'info',
  [transportStatuses.inProgress]: 'info',
};

@Component({
  imports: [CurrencyPipe, Badge, WorkspaceTableActions, WorkspaceTableReferenceLinks],
  selector: 'tr[app-workspace-table-row]',
  templateUrl: './workspace-table-row.html',
})
export class WorkspaceTableRow {
  readonly record = input.required<MasterDataRecord>();
  readonly columns = input.required<readonly EntityColumn[]>();
  readonly recordLabel = input<(record: MasterDataRecord) => string>();
  readonly compactRows = input(false);
  readonly selectable = input(false);
  readonly selectedIds = input<ReadonlySet<string>>(new Set());
  readonly canUpdate = input(true);
  readonly canDelete = input(true);
  readonly transportActions = input(false);
  readonly packageActions = input(false);
  readonly dateZone = input<DateZone>('local');
  readonly dateFormat = input<DateFormat>('medium');
  readonly referenceKinds = input<EntityReferenceData['kinds']>({});
  readonly referenceTargets = input<EntityReferenceData['targets']>({});
  readonly referencePreviews = input<EntityReferenceData['previews']>({});
  readonly valueLabels = input<EntityReferenceData['labels']>({});
  readonly rowSelection = output<{ readonly record: MasterDataRecord; readonly event: Event }>();
  readonly edit = output<MasterDataRecord>();
  readonly remove = output<MasterDataRecord>();
  readonly completeTransport = output<MasterDataRecord>();
  readonly startTransport = output<MasterDataRecord>();
  readonly cancelTransport = output<MasterDataRecord>();
  readonly finishPackage = output<MasterDataRecord>();
  protected readonly isTimestampField = isTimestampField;

  protected displayValue(key: string): string {
    return displayRecordValue(
      this.record(),
      key,
      this.valueLabels(),
      this.dateZone(),
      this.dateFormat(),
    );
  }

  protected currencyValue(key: string): number {
    const value = Number(this.record().fields[key]);
    return Number.isFinite(value) ? value : 0;
  }

  protected isWholesaleTransport(): boolean {
    return this.record().fields['type'] === transportTypes.wholesale;
  }

  protected statusTone(status: string): BadgeTone {
    return statusTones[status] ?? 'neutral';
  }

  protected recordActionLabel(): string {
    const record = this.record();
    const recordLabel = this.recordLabel();
    if (recordLabel) return recordLabel(record);
    const make = record.fields['make'];
    const model = record.fields['model'];
    if (typeof make === 'string' && typeof model === 'string') {
      return `${make} ${model}`.trim();
    }

    const labelColumn = this.columns().find((column) => column.key !== 'id') ?? this.columns()[0];
    return labelColumn ? this.displayValue(labelColumn.key) : record.id;
  }

  protected referenceLinksFor(key: string): readonly {
    readonly kind: EntityKind;
    readonly id: string;
    readonly preview: EntityReferencePreview;
  }[] {
    const rawValue = this.record().fields[key];
    if (typeof rawValue !== 'string' || rawValue === '') {
      return [];
    }

    return splitReferenceIds(rawValue).flatMap((id) => {
      const kind = this.referenceTargets()[key]?.[id] ?? this.referenceKinds()[key];
      const preview = this.referencePreviews()[key]?.[id];
      return kind && this.valueLabels()[key]?.[id] && preview ? [{ kind, id, preview }] : [];
    });
  }

  protected onRowSelection(event: Event): void {
    this.rowSelection.emit({ record: this.record(), event });
  }
}
