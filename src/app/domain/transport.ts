import {
  EntityValue,
  MasterDataRecord,
  MasterDataSeed,
  packageStatuses,
  transportStatuses,
} from './master-data';

export function canTransitionTransportStatus(
  currentStatus: EntityValue | undefined,
  targetStatus:
    | typeof transportStatuses.inProgress
    | typeof transportStatuses.completed
    | typeof transportStatuses.cancelled,
): boolean {
  if (targetStatus === transportStatuses.completed)
    return currentStatus === transportStatuses.inProgress;
  if (targetStatus === transportStatuses.inProgress)
    return currentStatus === transportStatuses.scheduled;
  return (
    currentStatus === transportStatuses.scheduled || currentStatus === transportStatuses.inProgress
  );
}

export interface TransportEntry {
  readonly packageIds: readonly string[];
  readonly type: string;
  readonly price: string;
  readonly driverId: string;
  readonly vehicleId: string;
  readonly addressId: string;
  readonly estimatedDeparture: string;
  readonly estimatedArrival: string;
}

export type TransportEntryErrors = Partial<Record<keyof TransportEntry, string>>;

export function isTransportable(record: MasterDataRecord): boolean {
  return record.fields['status'] === packageStatuses.active;
}

export function validateTransportEntry(
  entry: TransportEntry,
  data: MasterDataSeed,
): TransportEntryErrors {
  const errors: Record<string, string> = {};
  if (!entry.type) {
    errors['type'] = 'Select a transport type.';
  }
  const required = [
    ['driverId', 'drivers', 'Select a driver.'],
    ['vehicleId', 'vehicles', 'Select a vehicle.'],
    ['addressId', 'addresses', 'Select an address.'],
  ] as const;
  for (const [key, kind, message] of required) {
    if (!data[kind].some((record) => record.id === entry[key])) {
      errors[key] = message;
    }
  }

  if (entry.packageIds.length === 0) {
    errors['packageIds'] = 'Select at least one package.';
  }
  const departure = Date.parse(entry.estimatedDeparture);
  const arrival = Date.parse(entry.estimatedArrival);
  if (Number.isNaN(departure)) {
    errors['estimatedDeparture'] = 'Enter the estimated departure.';
  }
  if (Number.isNaN(arrival)) {
    errors['estimatedArrival'] = 'Enter the estimated arrival.';
  } else if (!Number.isNaN(departure) && arrival <= departure) {
    errors['estimatedArrival'] = 'The estimated arrival must be after the estimated departure.';
  }
  return errors;
}

export function hasTransportErrors(errors: TransportEntryErrors): boolean {
  return Object.keys(errors).length > 0;
}
