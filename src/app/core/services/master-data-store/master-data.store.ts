import { InjectionToken, inject, Service, signal, WritableSignal } from '@angular/core';
import {
  EntityKind,
  EntityValue,
  entityDefinitions,
  isPackageFinishable,
  MasterDataRecord,
  MasterDataSeed,
  RecordStatus,
  packageStatuses,
  recordStatuses,
  supportsRecordStatus,
  splitReferenceIds,
  transportStatuses,
  calculateTransportPrice,
  validateTagAssignment,
  validatePackage,
  validateTransport,
} from '../../../domain/master-data';
import {
  HarvestEntry,
  hasHarvestErrors,
  harvestedGrowthStage,
  labelsOf,
  nextSequentialLabels,
  validateHarvestEntries,
} from '../../../domain/harvest';
import { canTransitionTransportStatus } from '../../../domain/transport';
import { mockMasterData } from '../../../data/mock-master-data';
import { recordId } from '../../../data/record-id';

interface MasterDataRepository {
  list(kind: EntityKind): readonly MasterDataRecord[];
  snapshot(): MasterDataSeed;
  create(kind: EntityKind, fields: Readonly<Record<string, EntityValue>>): MasterDataRecord;
  update(
    kind: EntityKind,
    id: string,
    fields: Readonly<Record<string, EntityValue>>,
  ): MasterDataRecord;
  updateRecordStatuses(kind: EntityKind, ids: readonly string[], status: RecordStatus): void;
  transitionTransports(
    ids: readonly string[],
    status:
      | typeof transportStatuses.inProgress
      | typeof transportStatuses.completed
      | typeof transportStatuses.cancelled,
  ): void;
  finishPackages(ids: readonly string[]): void;
  remove(kind: EntityKind, id: string): void;
  harvest(entries: readonly HarvestEntry[]): readonly MasterDataRecord[];
}

export const MASTER_DATA_REPOSITORY = new InjectionToken<MasterDataRepository>(
  'MASTER_DATA_REPOSITORY',
  { providedIn: 'root', factory: () => inject(MasterDataStore) },
);

@Service()
export class MasterDataStore implements MasterDataRepository {
  protected readonly data: WritableSignal<MasterDataSeed> = signal(this.loadInitialData());

  list(kind: EntityKind): readonly MasterDataRecord[] {
    return this.data()[kind];
  }

  snapshot(): MasterDataSeed {
    return this.data();
  }

  create(kind: EntityKind, fields: Readonly<Record<string, EntityValue>>): MasterDataRecord {
    if (kind === 'tags') {
      const error = validateTagAssignment(fields, this.data());
      if (error) throw new Error(error);
    }
    if (kind === 'transports') {
      fields =
        kind === 'transports'
          ? { ...fields, price: calculateTransportPrice(fields, this.data()) }
          : fields;
      const error = validateTransport(fields, this.data());
      if (error) throw new Error(error);
    }
    const now = new Date().toISOString();
    if (kind === 'packages') {
      const error = validatePackage(fields, this.data());
      if (error) throw new Error(error);
      fields = packageFinishFields(fields, undefined, now);
    }
    const record = {
      id: nextRecordId(kind, this.list(kind)),
      fields: {
        ...fields,
        ...this.generatedLabels(kind, now),
        createdAt: now,
        updatedAt: now,
      },
    };
    this.commit(
      updateTransportPackages(
        {
          ...this.data(),
          [kind]: [...this.list(kind), record],
        },
        kind,
        record,
      ),
    );
    return record;
  }

  update(
    kind: EntityKind,
    id: string,
    fields: Readonly<Record<string, EntityValue>>,
  ): MasterDataRecord {
    const result = updateRecord(this.data(), kind, id, fields);
    this.commit(result.data);
    return result.record;
  }

  updateRecordStatuses(kind: EntityKind, ids: readonly string[], status: RecordStatus): void {
    const data = this.data();
    const selected = new Set(ids);
    const expected =
      status === recordStatuses.active ? recordStatuses.inactive : recordStatuses.active;
    const records = data[kind].filter((record) => selected.has(record.id));
    if (
      !supportsRecordStatus(entityDefinitions[kind]) ||
      (status !== recordStatuses.active && status !== recordStatuses.inactive) ||
      ids.length === 0 ||
      records.length !== ids.length ||
      records.some((record) => record.fields['status'] !== expected)
    ) {
      throw new Error('Cannot update record statuses: the selection or status is invalid.');
    }

    const now = new Date().toISOString();
    let updated = data;
    for (const record of records) {
      updated = updateRecord(updated, kind, record.id, { ...record.fields, status }, now).data;
    }
    this.commit(updated);
  }

  transitionTransports(
    ids: readonly string[],
    status:
      | typeof transportStatuses.inProgress
      | typeof transportStatuses.completed
      | typeof transportStatuses.cancelled,
  ): void {
    const data = this.data();
    const selected = new Set(ids);
    if (
      ids.length === 0 ||
      selected.size !== ids.length ||
      data.transports.filter(
        (record) =>
          selected.has(record.id) && canTransitionTransportStatus(record.fields['status'], status),
      ).length !== ids.length
    ) {
      throw new Error('Cannot update transports: the selection or status has changed.');
    }

    let updated = data;
    for (const id of ids) {
      const record = data.transports.find((item) => item.id === id);
      if (!record) throw new Error(`Cannot update missing transports record: ${id}`);
      updated = updateRecord(updated, 'transports', id, { ...record.fields, status }).data;
    }
    this.commit(updated);
  }

  finishPackages(ids: readonly string[]): void {
    const data = this.data();
    const selected = new Set(ids);
    const packages = data.packages.filter((record) => selected.has(record.id));
    if (
      ids.length === 0 ||
      selected.size !== ids.length ||
      packages.length !== ids.length ||
      !packages.every(isPackageFinishable)
    ) {
      throw new Error('Cannot finish packages: the selection or package details have changed.');
    }
    const now = new Date().toISOString();
    let updated = data;
    for (const record of packages) {
      updated = updateRecord(
        updated,
        'packages',
        record.id,
        {
          ...record.fields,
          status: packageStatuses.finished,
        },
        now,
      ).data;
    }
    this.commit(updated);
  }

  private generatedLabels(kind: EntityKind, now: string): Record<string, string> {
    const year = new Date(now).getUTCFullYear();
    return Object.fromEntries(
      entityDefinitions[kind].fields.flatMap((field) =>
        field.autoLabelPrefix
          ? [
              [
                field.key,
                nextSequentialLabels(
                  field.autoLabelPrefix,
                  year,
                  labelsOf(this.list(kind), field.key),
                  1,
                )[0],
              ],
            ]
          : [],
      ),
    );
  }

  remove(kind: EntityKind, id: string): void {
    const records = this.list(kind);
    if (!records.some((record) => record.id === id)) {
      throw new Error(`Cannot remove missing ${kind} record: ${id}`);
    }

    this.commit({
      ...this.data(),
      [kind]: records.filter((record) => record.id !== id),
    });
  }

  harvest(entries: readonly HarvestEntry[]): readonly MasterDataRecord[] {
    const data = this.data();
    if (entries.length === 0 || hasHarvestErrors(validateHarvestEntries(entries, data))) {
      throw new Error('Cannot harvest: the harvest details are invalid.');
    }

    const now = new Date().toISOString();
    const year = new Date(now).getUTCFullYear();
    const harvestLabels = nextSequentialLabels(
      'HRV',
      year,
      labelsOf(data.harvests, 'harvestLabel'),
      entries.length,
    );
    const packageLabels = nextSequentialLabels(
      'PKG',
      year,
      labelsOf(data.packages, 'packageLabel'),
      entries.length,
    );
    const packages = [...data.packages];
    const harvests = [...data.harvests];
    const harvestedIds = new Set(entries.map((entry) => entry.plantId));

    entries.forEach((entry, index) => {
      const plant = data.plants.find((candidate) => candidate.id === entry.plantId);
      const strainId = plant?.fields['strainId'] ?? '';
      const timestamps = { createdAt: now, updatedAt: now };
      const harvestedPackage = {
        id: nextRecordId('packages', packages),
        fields: {
          packageLabel: packageLabels[index],
          itemId: entry.itemId,
          strainId,
          quantity: entry.quantity,
          unit: entry.unit,
          locationId: entry.locationId,
          status: recordStatuses.active,
          ...timestamps,
        },
      };
      packages.push(harvestedPackage);
      harvests.push({
        id: nextRecordId('harvests', harvests),
        fields: {
          harvestLabel: harvestLabels[index],
          plantId: entry.plantId,
          packageId: harvestedPackage.id,
          strainId,
          quantity: entry.quantity,
          unit: entry.unit,
          locationId: entry.locationId,
          ...timestamps,
        },
      });
    });

    this.commit({
      ...data,
      packages,
      harvests,
      plants: data.plants.map((plant) =>
        harvestedIds.has(plant.id)
          ? {
              ...plant,
              fields: { ...plant.fields, growthStage: harvestedGrowthStage, updatedAt: now },
            }
          : plant,
      ),
    });
    return harvests.slice(data.harvests.length);
  }

  protected loadInitialData(): MasterDataSeed {
    return mockMasterData;
  }

  protected persist(_data: MasterDataSeed): void {}

  private commit(data: MasterDataSeed): void {
    this.persist(data);
    this.data.set(data);
  }
}

function updateRecord(
  data: MasterDataSeed,
  kind: EntityKind,
  id: string,
  fields: Readonly<Record<string, EntityValue>>,
  now = new Date().toISOString(),
): { data: MasterDataSeed; record: MasterDataRecord } {
  const records = data[kind];
  const previous = records.find((record) => record.id === id);
  if (!previous) throw new Error(`Cannot update missing ${kind} record: ${id}`);
  if (kind === 'tags') {
    const error = validateTagAssignment(fields, data, id);
    if (error) throw new Error(error);
  }
  if (kind === 'transports') {
    fields = { ...fields, price: calculateTransportPrice(fields, data) };
    const error = validateTransport(fields, data, id);
    if (error) throw new Error(error);
  }
  if (kind === 'packages') {
    const error = validatePackage(fields, data, id);
    if (error) throw new Error(error);
    fields = packageFinishFields(fields, previous, now);
  }
  const createdAt = previous.fields['createdAt'];
  if (typeof createdAt !== 'string') {
    throw new Error(`Missing creation timestamp for ${kind} record: ${id}`);
  }
  const record = {
    id,
    fields: {
      ...fields,
      ...preservedLabels(kind, previous),
      createdAt,
      updatedAt: now,
    },
  };
  return {
    data: updateTransportPackages(
      {
        ...data,
        [kind]: records.map((item) => (item.id === id ? record : item)),
      },
      kind,
      record,
      previous,
    ),
    record,
  };
}

function packageFinishFields(
  fields: Readonly<Record<string, EntityValue>>,
  previous: MasterDataRecord | undefined,
  now: string,
): Readonly<Record<string, EntityValue>> {
  const { finishDate: _finishDate, ...rest } = fields;
  if (fields['status'] !== packageStatuses.finished) return rest;
  if (previous?.fields['status'] === packageStatuses.finished) {
    const finishDate = previous.fields['finishDate'];
    return finishDate === undefined ? rest : { ...rest, finishDate };
  }
  return { ...rest, finishDate: now };
}

function updateTransportPackages(
  data: MasterDataSeed,
  kind: EntityKind,
  record: MasterDataRecord,
  previous?: MasterDataRecord,
): MasterDataSeed {
  if (kind !== 'transports') {
    return data;
  }
  const status = record.fields['status'];
  const previousStatus = previous?.fields['status'];
  const wasOpen =
    previousStatus === transportStatuses.scheduled ||
    previousStatus === transportStatuses.inProgress;
  const packageStatus =
    status === transportStatuses.scheduled
      ? packageStatuses.transporting
      : status === transportStatuses.inProgress
        ? packageStatuses.onHold
        : status === transportStatuses.completed
          ? packageStatuses.transported
          : status === transportStatuses.cancelled
            ? packageStatuses.active
            : undefined;
  const packageIds = new Set(splitReferenceIds(String(record.fields['packageIds'] ?? '')));
  const previousIds = new Set(splitReferenceIds(String(previous?.fields['packageIds'] ?? '')));
  return {
    ...data,
    packages: data.packages.map((item) => {
      const released = wasOpen && previousIds.has(item.id) && !packageIds.has(item.id);
      const changed =
        packageIds.has(item.id) && (!previousIds.has(item.id) || status !== previousStatus);
      const nextStatus = released ? packageStatuses.onHold : changed ? packageStatus : undefined;
      return nextStatus
        ? {
            ...item,
            fields: { ...item.fields, status: nextStatus, updatedAt: record.fields['updatedAt'] },
          }
        : item;
    }),
  };
}

function preservedLabels(kind: EntityKind, record: MasterDataRecord): Record<string, EntityValue> {
  return Object.fromEntries(
    entityDefinitions[kind].fields.flatMap((field) =>
      field.autoLabelPrefix ? [[field.key, record.fields[field.key]]] : [],
    ),
  );
}

function nextRecordId(kind: EntityKind, records: readonly MasterDataRecord[]): string {
  const prefix = entityDefinitions[kind].singularLabel.toLocaleLowerCase().replaceAll(' ', '-');
  const greatestSequence = records.reduce((greatest, record) => {
    const suffix = new RegExp(`^${prefix}-(\\d+)$`).exec(record.id)?.[1];
    return suffix ? Math.max(greatest, Number(suffix)) : greatest;
  }, 0);

  return recordId(prefix, greatestSequence + 1);
}
