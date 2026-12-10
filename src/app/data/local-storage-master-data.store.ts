import { inject, InjectionToken, Service } from '@angular/core';
import { entityKinds, MasterDataRecord, MasterDataSeed } from '../domain/master-data';
import { mockMasterData } from './mock-master-data';
import { MasterDataStore } from './master-data.store';

export const MASTER_DATA_STORAGE_KEY = 'crest.master-data';

export const MASTER_DATA_STORAGE = new InjectionToken<Storage>('MASTER_DATA_STORAGE', {
  providedIn: 'root',
  factory: () => globalThis.localStorage,
});

@Service()
export class LocalStorageMasterDataStore extends MasterDataStore {
  private readonly storage = inject(MASTER_DATA_STORAGE);

  protected override loadInitialData(): MasterDataSeed {
    return loadStoredData(inject(MASTER_DATA_STORAGE));
  }

  protected override persist(data: MasterDataSeed): void {
    this.storage.setItem(MASTER_DATA_STORAGE_KEY, JSON.stringify(data));
  }
}

function loadStoredData(storage: Storage): MasterDataSeed {
  const serialized = storage.getItem(MASTER_DATA_STORAGE_KEY);
  if (serialized === null) {
    storage.setItem(MASTER_DATA_STORAGE_KEY, JSON.stringify(mockMasterData));
    return mockMasterData;
  }

  const parsed: unknown = JSON.parse(serialized);
  if (isMasterDataSeed(parsed)) {
    return parsed;
  }

  throw new Error(
    `Stored CREST data in "${MASTER_DATA_STORAGE_KEY}" is invalid.`,
  );
}

function isMasterDataSeed(value: unknown): value is MasterDataSeed {
  return (
    isObject(value) &&
    (value['lastDemoTagNumber'] === undefined ||
      (typeof value['lastDemoTagNumber'] === 'string' && /^\d{24}$/.test(value['lastDemoTagNumber']))) &&
    entityKinds.every((kind) => isRecordCollection(value[kind])) &&
    isRecordCollection(value['tags']) &&
    value['tags'].every((tag) =>
      typeof tag.fields['tagId'] === 'string' && /^\d{24}$/.test(tag.fields['tagId']),
    )
  );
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
    isTimestamp(fields['createdAt']) &&
    isTimestamp(fields['updatedAt']) &&
    Object.values(fields).every(
      (field) =>
        typeof field === 'string' ||
        typeof field === 'boolean' ||
        (typeof field === 'number' && Number.isFinite(field)),
    )
  );
}

function isTimestamp(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)) {
    return false;
  }
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString() === value;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
