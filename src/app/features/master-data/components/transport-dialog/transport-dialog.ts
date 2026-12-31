import { Component, computed, input, output, signal, viewChild } from '@angular/core';
import { fromDateTimeInput } from '../../../../domain/date-time-input';
import {
  EntityReferenceOption,
  MasterDataRecord,
  MasterDataSeed,
  entityDefinitions,
  calculateTransportPrice,
  getEntityReferenceData,
  transportTypes,
} from '../../../../domain/master-data';
import {
  TransportEntry,
  TransportEntryErrors,
  hasTransportErrors,
  validateTransportEntry,
} from '../../../../domain/transport';
import { Modal } from '../../../../shared/components/modal/modal';
import {
  RecordReference,
  RecordReferenceList,
} from '../../../../shared/components/record-reference-list/record-reference-list';
import { SearchableSelect } from '../../../../shared/components/searchable-select/searchable-select';

@Component({
  imports: [Modal, RecordReferenceList, SearchableSelect],
  selector: 'app-transport-dialog',
  templateUrl: './transport-dialog.html',
})
export class TransportDialog {
  readonly packages = input.required<readonly MasterDataRecord[]>();
  readonly references = input.required<readonly RecordReference[]>();
  readonly data = input.required<MasterDataSeed>();
  readonly confirm = output<TransportEntry>();
  readonly cancel = output<void>();

  protected readonly modal = viewChild.required(Modal);
  protected readonly driverId = signal('');
  protected readonly vehicleId = signal('');
  protected readonly addressId = signal('');
  protected readonly type = signal<string>(transportTypes.affiliated);
  protected readonly departure = signal('');
  protected readonly arrival = signal('');
  protected readonly submitted = signal(false);
  protected readonly selects = [
    { key: 'driverId', label: 'Driver', value: this.driverId },
    { key: 'vehicleId', label: 'Vehicle', value: this.vehicleId },
    { key: 'addressId', label: 'Address', value: this.addressId },
  ] as const;
  protected readonly dateTimes = [
    { key: 'estimatedDeparture', label: 'Estimated departure', value: this.departure },
    { key: 'estimatedArrival', label: 'Estimated arrival', value: this.arrival },
  ] as const;
  protected readonly options = computed(
    () => getEntityReferenceData('transports', entityDefinitions.transports, this.data()).options,
  );
  protected readonly calculatedPrice = computed(() => {
    const price = calculateTransportPrice(
      {
        type: this.type(),
        packageIds: this.packages()
          .map((record) => record.id)
          .join(','),
      },
      this.data(),
    );
    return price.toFixed(2);
  });
  protected readonly entry = computed<TransportEntry>(() => ({
    packageIds: this.packages().map((record) => record.id),
    type: this.type(),
    price: this.calculatedPrice(),
    driverId: this.driverId(),
    vehicleId: this.vehicleId(),
    addressId: this.addressId(),
    estimatedDeparture: fromDateTimeInput(this.departure()),
    estimatedArrival: fromDateTimeInput(this.arrival()),
  }));
  protected readonly errors = computed<TransportEntryErrors>(() =>
    validateTransportEntry(this.entry(), this.data()),
  );
  private confirmed = false;

  protected optionsFor(key: string): readonly EntityReferenceOption[] {
    return this.options()[key] ?? [];
  }

  protected error(key: keyof TransportEntryErrors): string | null {
    return this.submitted() ? (this.errors()[key] ?? null) : null;
  }

  protected submit(): void {
    if (this.modal().isClosing()) {
      return;
    }
    this.submitted.set(true);
    if (hasTransportErrors(this.errors())) {
      return;
    }
    this.confirmed = true;
    this.modal().close();
  }

  protected onClosed(): void {
    if (this.confirmed) {
      this.confirm.emit(this.entry());
    } else {
      this.cancel.emit();
    }
  }
}
