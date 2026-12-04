import { inject, InjectionToken, Service } from '@angular/core';
import { entityKinds, MasterDataRecord, MasterDataSeed } from '../domain/master-data';
import { mockMasterData } from './mock-master-data';
import { MasterDataStore } from './master-data.store';

export const MASTER_DATA_STORAGE_KEY = 'crest.master-data';
const storageVersion = 2;
const previousStorageVersion = 1;

export const MASTER_DATA_STORAGE = new InjectionToken<Storage>('MASTER_DATA_STORAGE', {
  providedIn: 'root',
  factory: () => globalThis.localStorage,
});

interface StoredMasterData {
  readonly version: number;
  readonly data: MasterDataSeed;
}

@Service()
export class LocalStorageMasterDataStore extends MasterDataStore {
  private readonly storage = inject(MASTER_DATA_STORAGE);

  protected override loadInitialData(): MasterDataSeed {
    return loadStoredData(inject(MASTER_DATA_STORAGE));
  }

  protected override persist(data: MasterDataSeed): void {
    this.storage.setItem(
      MASTER_DATA_STORAGE_KEY,
      JSON.stringify({ version: storageVersion, data } satisfies StoredMasterData),
    );
  }
}

function loadStoredData(storage: Storage): MasterDataSeed {
  const serialized = storage.getItem(MASTER_DATA_STORAGE_KEY);
  if (serialized === null) {
    storage.setItem(
      MASTER_DATA_STORAGE_KEY,
      JSON.stringify({ version: storageVersion, data: mockMasterData } satisfies StoredMasterData),
    );
    return mockMasterData;
  }

  const parsed: unknown = JSON.parse(serialized);
  if (!isObject(parsed) || !isMasterDataSeed(parsed['data'])) {
    throw new Error(
      `Stored CREST data in "${MASTER_DATA_STORAGE_KEY}" is invalid or uses an unsupported version.`,
    );
  }

  if (parsed['version'] === storageVersion) {
    return parsed['data'];
  }

  if (parsed['version'] === previousStorageVersion) {
    const migrated = migrateTagIdentifiers(parsed['data']);
    persistStoredData(storage, migrated);
    return migrated;
  }

  throw new Error(
    `Stored CREST data in "${MASTER_DATA_STORAGE_KEY}" is invalid or uses an unsupported version.`,
  );
}

function persistStoredData(storage: Storage, data: MasterDataSeed): void {
  storage.setItem(
    MASTER_DATA_STORAGE_KEY,
    JSON.stringify({ version: storageVersion, data } satisfies StoredMasterData),
  );
}

function isMasterDataSeed(value: unknown): value is MasterDataSeed {
  return (
    isObject(value) &&
    entityKinds.every((kind) => isRecordCollection(value[kind]))
  );
}

function migrateTagIdentifiers(data: MasterDataSeed): MasterDataSeed {
  return {
    ...data,
    tags: data.tags.map((record) => {
      const fields = Object.fromEntries(
        Object.entries(record.fields).filter(([key]) => key !== 'tagUuid'),
      );
      return {
        ...record,
        fields: { ...fields, tagId: record.id },
      };
    }),
  };
}

function isRecordCollection(value: unknown): value is readonly MasterDataRecord[] {
  if (!Array.isArray(value)) {
    return false;
  }

  const ids = new Set<string>();
  return value.every((record) => {
    if (!isMasterDataRecord(record) || ids.has(record.id)) {
      return false;
    }

    ids.add(record.id);
    return true;
  });
}

function isMasterDataRecord(value: unknown): value is MasterDataRecord {
  if (!isObject(value) || typeof value['id'] !== 'string' || value['id'].length === 0) {
    return false;
  }

  const fields = value['fields'];
  return (
    isObject(fields) &&
    Object.values(fields).every(
      (field) =>
        typeof field === 'string' ||
        typeof field === 'boolean' ||
        (typeof field === 'number' && Number.isFinite(field)),
    )
  );
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
