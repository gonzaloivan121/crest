import { InjectionToken, inject, Service, signal, WritableSignal } from '@angular/core';
import {
  EntityKind,
  EntityValue,
  entityDefinitions,
  MasterDataRecord,
  MasterDataSeed,
  packageStatuses,
  recordStatuses,
  splitReferenceIds,
  transportStatuses,
  validateTagAssignment,
  validateTransport,
} from '../domain/master-data';
import {
  HarvestEntry,
  hasHarvestErrors,
  harvestedGrowthStage,
  labelsOf,
  nextSequentialLabels,
  validateHarvestEntries,
} from '../domain/harvest';
import { mockMasterData } from './mock-master-data';
import { recordId } from './record-id';

interface MasterDataRepository {
  list(kind: EntityKind): readonly MasterDataRecord[];
  snapshot(): MasterDataSeed;
  create(kind: EntityKind, fields: Readonly<Record<string, EntityValue>>): MasterDataRecord;
  update(
    kind: EntityKind,
    id: string,
    fields: Readonly<Record<string, EntityValue>>,
  ): MasterDataRecord;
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
      const error = validateTransport(fields, this.data());
      if (error) throw new Error(error);
    }
    const now = new Date().toISOString();
    const record = {
      id: nextRecordId(kind, this.list(kind)),
      fields: {
        ...fields,
        ...this.generatedLabels(kind, now),
        createdAt: now,
        updatedAt: now,
      },
    };
    this.commit(completeTransport({
      ...this.data(),
      [kind]: [...this.list(kind), record],
    }, kind, record));
    return record;
  }

  update(
    kind: EntityKind,
    id: string,
    fields: Readonly<Record<string, EntityValue>>,
  ): MasterDataRecord {
    const records = this.list(kind);
    const index = records.findIndex((record) => record.id === id);
    if (index < 0) {
      throw new Error(`Cannot update missing ${kind} record: ${id}`);
    }
    if (kind === 'tags') {
      const error = validateTagAssignment(fields, this.data(), id);
      if (error) throw new Error(error);
    }
    if (kind === 'transports') {
      const error = validateTransport(fields, this.data(), id);
      if (error) throw new Error(error);
    }

    const createdAt = records[index].fields['createdAt'];
    if (typeof createdAt !== 'string') {
      throw new Error(`Missing creation timestamp for ${kind} record: ${id}`);
    }
    const updated = {
      id,
      fields: {
        ...fields,
        ...preservedLabels(kind, records[index]),
        createdAt,
        updatedAt: new Date().toISOString(),
      },
    };
    this.commit(completeTransport({
      ...this.data(),
      [kind]: this.list(kind).map((record) => (record.id === id ? updated : record)),
    }, kind, updated));
    return updated;
  }

  private generatedLabels(kind: EntityKind, now: string): Record<string, string> {
    const year = new Date(now).getUTCFullYear();
    return Object.fromEntries(
      entityDefinitions[kind].fields.flatMap((field) =>
        field.autoLabelPrefix
          ? [[field.key, nextSequentialLabels(field.autoLabelPrefix, year, labelsOf(this.list(kind), field.key), 1)[0]]]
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
          ? { ...plant, fields: { ...plant.fields, growthStage: harvestedGrowthStage, updatedAt: now } }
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

// Completing a transport moves its packages to the Transported status.
function completeTransport(
  data: MasterDataSeed,
  kind: EntityKind,
  record: MasterDataRecord,
): MasterDataSeed {
  if (kind !== 'transports' || record.fields['status'] !== transportStatuses.completed) {
    return data;
  }
  const packageIds = new Set(splitReferenceIds(String(record.fields['packageIds'] ?? '')));
  return {
    ...data,
    packages: data.packages.map((item) =>
      packageIds.has(item.id)
        ? {
            ...item,
            fields: {
              ...item.fields,
              status: packageStatuses.transported,
              updatedAt: String(record.fields['updatedAt']),
            },
          }
        : item,
    ),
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
  const greatestSequence = records
    .reduce((greatest, record) => {
      const suffix = new RegExp(`^${prefix}-(\\d+)$`).exec(record.id)?.[1];
      return suffix ? Math.max(greatest, Number(suffix)) : greatest;
    }, 0);

  return recordId(prefix, greatestSequence + 1);
}
