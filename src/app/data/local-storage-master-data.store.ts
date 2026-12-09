import { inject, InjectionToken, Service } from '@angular/core';
import { entityKinds, MasterDataRecord, MasterDataSeed } from '../domain/master-data';
import { mockMasterData } from './mock-master-data';
import { MasterDataStore } from './master-data.store';
import { nextDemoTagNumber } from './demo-tag-number';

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
    const legacyTags = parsed.tags.filter((tag) =>
      typeof tag.fields['tagId'] === 'string' && /^tag-\d+$/.test(tag.fields['tagId']),
    );
    if (legacyTags.length === 0) return parsed;

    const converted = parsed.tags.filter((tag) => !legacyTags.includes(tag));
    let lastIssued = parsed.lastDemoTagNumber;
    const tags = parsed.tags.map((tag) => {
      if (!legacyTags.includes(tag)) return tag;
      lastIssued = nextDemoTagNumber(converted, lastIssued);
      const updated = { ...tag, fields: { ...tag.fields, tagId: lastIssued } };
      converted.push(updated);
      return updated;
    });
    const updated = { ...parsed, tags, lastDemoTagNumber: lastIssued };
    storage.setItem(MASTER_DATA_STORAGE_KEY, JSON.stringify(updated));
    return updated;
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
    entityKinds.every((kind) => isRecordCollection(value[kind]))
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
