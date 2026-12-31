import { Component, computed, input, linkedSignal, output, signal, viewChild } from '@angular/core';
import {
  MasterDataRecord,
  MasterDataSeed,
  getEntityRecordLabel,
  recordStatuses,
  unitOfMeasureOptions,
} from '../../../../domain/master-data';
import {
  HarvestEntry,
  HarvestEntryErrors,
  defaultHarvestUnit,
  hasHarvestErrors,
  harvestMaxQuantity,
  validateHarvestEntries,
} from '../../../../domain/harvest';
import { Modal } from '../../../../shared/components/modal/modal';
import { RecordReference } from '../../../../shared/components/record-reference-list/record-reference-list';
import { ReferenceLink } from '../../../../shared/components/reference-link/reference-link';
import { SearchableSelect } from '../../../../shared/components/searchable-select/searchable-select';

interface HarvestRow {
  readonly plantId: string;
  readonly quantity: string;
  readonly locationId: string;
}

@Component({
  imports: [Modal, ReferenceLink, SearchableSelect],
  selector: 'app-harvest-dialog',
  templateUrl: './harvest-dialog.html',
})
export class HarvestDialog {
  readonly plants = input.required<readonly MasterDataRecord[]>();
  readonly references = input.required<readonly RecordReference[]>();
  readonly data = input.required<MasterDataSeed>();
  readonly confirm = output<readonly HarvestEntry[]>();
  readonly cancel = output<void>();

  protected readonly modal = viewChild.required(Modal);
  protected readonly previews = computed(
    () => new Map(this.references().map((reference) => [reference.id, reference.preview])),
  );
  protected readonly units = unitOfMeasureOptions;
  protected readonly maxQuantity = harvestMaxQuantity;
  protected readonly submitted = signal(false);
  private readonly items = computed(() =>
    this.data().items.filter((item) => item.fields['status'] === recordStatuses.active),
  );
  protected readonly itemOptions = computed(() =>
    this.items().map((item) => ({
      value: item.id,
      label: getEntityRecordLabel('items', item, this.data()),
    })),
  );
  protected readonly locationOptions = computed(() =>
    this.data().locations.map((location) => ({
      value: location.id,
      label: getEntityRecordLabel('locations', location, this.data()),
    })),
  );
  protected readonly itemId = linkedSignal(() => {
    const items = this.items();
    return (
      (items.find((item) => String(item.fields['itemName']).startsWith('Flower')) ?? items[0])
        ?.id ?? ''
    );
  });
  protected readonly unit = signal<string>(defaultHarvestUnit);
  protected readonly rows = linkedSignal<readonly HarvestRow[]>(() => {
    const plants = this.plants();
    return plants.map((plant) => ({
      plantId: plant.id,
      quantity: '',
      locationId: String(plant.fields['locationId'] ?? ''),
    }));
  });
  protected readonly entries = computed<readonly HarvestEntry[]>(() =>
    this.rows().map((row) => ({
      plantId: row.plantId,
      itemId: this.itemId(),
      locationId: row.locationId,
      quantity: row.quantity.trim() === '' ? Number.NaN : Number(row.quantity),
      unit: this.unit(),
    })),
  );
  protected readonly errors = computed<readonly HarvestEntryErrors[]>(() =>
    validateHarvestEntries(this.entries(), this.data()),
  );
  protected readonly sharedErrors = computed(() => ({
    itemId: this.errors().find((errors) => errors.itemId)?.itemId,
    unit: this.errors().find((errors) => errors.unit)?.unit,
  }));
  private confirmed = false;

  protected plantTitle(plantId: string): string {
    const data = this.data();
    const plant = data.plants.find((candidate) => candidate.id === plantId);
    if (!plant) {
      return plantId;
    }
    const strain = data.strains.find((candidate) => candidate.id === plant.fields['strainId']);
    const strainLabel = strain ? getEntityRecordLabel('strains', strain, data) : 'No strain';
    return `${getEntityRecordLabel('plants', plant, data)} · ${strainLabel}`;
  }

  protected updateRow(index: number, change: Partial<HarvestRow>): void {
    this.rows.update((rows) =>
      rows.map((row, rowIndex) => (rowIndex === index ? { ...row, ...change } : row)),
    );
  }

  protected visibleError(message: string | undefined): string | null {
    return this.submitted() && message ? message : null;
  }

  protected submit(): void {
    if (this.modal().isClosing()) {
      return;
    }
    this.submitted.set(true);
    if (hasHarvestErrors(this.errors())) {
      return;
    }
    this.confirmed = true;
    this.modal().close();
  }

  protected onClosed(): void {
    if (this.confirmed) {
      this.confirm.emit(this.entries());
    } else {
      this.cancel.emit();
    }
  }
}
