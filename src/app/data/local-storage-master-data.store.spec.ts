import { TestBed } from '@angular/core/testing';
import {
  LocalStorageMasterDataStore,
  MASTER_DATA_STORAGE,
  MASTER_DATA_STORAGE_KEY,
} from './local-storage-master-data.store';

describe('LocalStorageMasterDataStore', () => {
  beforeEach(() => {
    localStorage.removeItem(MASTER_DATA_STORAGE_KEY);
  });

  afterEach(() => {
    localStorage.removeItem(MASTER_DATA_STORAGE_KEY);
    TestBed.resetTestingModule();
  });

  it('converts legacy tag numbers without changing record IDs or assignments', () => {
    const initial = createStore().snapshot();
    const legacy = {
      ...initial,
      tags: initial.tags.map((tag) => ({ ...tag, fields: { ...tag.fields, tagId: tag.id } })),
    };
    localStorage.setItem(MASTER_DATA_STORAGE_KEY, JSON.stringify(legacy));
    TestBed.resetTestingModule();
    const restored = createStore();
    expect(restored.list('tags').map((tag) => tag.id)).toEqual(initial.tags.map((tag) => tag.id));
    expect(restored.list('tags').map((tag) => tag.fields['tagId']))
      .toEqual(initial.tags.map((tag) => tag.fields['tagId']));
    expect(restored.list('tags')[0].fields['assignedId']).toBe(initial.tags[0].fields['assignedId']);
    expect(JSON.parse(localStorage.getItem(MASTER_DATA_STORAGE_KEY) ?? 'null')).toEqual(restored.snapshot());
  });

  it('keeps the last issued tag number across deletion and reload', () => {
    const store = createStore();
    const tag = store.create('tags', { status: 'Available' });
    store.remove('tags', tag.id);
    TestBed.resetTestingModule();
    const next = createStore().create('tags', { status: 'Available' });
    expect(BigInt(String(next.fields['tagId']))).toBe(BigInt(String(tag.fields['tagId'])) + 1n);
  });

  it('persists record creation, updates, and deletion between store instances', () => {
    const firstStore = createStore();
    const initialCount = firstStore.list('addresses').length;
    const record = firstStore.create('addresses', {
      label: 'Persistent address',
      city: 'Trenton',
      state: 'NJ',
    });
    expect(JSON.parse(localStorage.getItem(MASTER_DATA_STORAGE_KEY) ?? 'null'))
      .toEqual(firstStore.snapshot());
    const updated = firstStore.update('addresses', record.id, {
      ...record.fields,
      city: 'Newark',
    });
    TestBed.resetTestingModule();

    const restoredStore = createStore();
    expect(restoredStore.list('addresses').find((entry) => entry.id === record.id)?.fields['city'])
      .toBe('Newark');
    expect(restoredStore.list('addresses').find((entry) => entry.id === record.id)?.fields)
      .toMatchObject({ createdAt: record.fields['createdAt'], updatedAt: updated.fields['updatedAt'] });

    restoredStore.remove('addresses', record.id);
    TestBed.resetTestingModule();

    expect(createStore().list('addresses')).toHaveLength(initialCount);
  });

  it('rejects invalid stored data instead of silently replacing it with fixtures', () => {
    localStorage.setItem(MASTER_DATA_STORAGE_KEY, '{"version":99,"data":{}}');

    expect(() => createStore()).toThrow(
      `Stored CREST data in "${MASTER_DATA_STORAGE_KEY}" is invalid.`,
    );
  });

  it('rejects stored records with missing or malformed timestamps', () => {
    const store = createStore();
    const snapshot = store.snapshot();
    const { createdAt: _createdAt, ...fields } = snapshot.employees[0].fields;
    const invalid = {
      ...snapshot,
      employees: [{ ...snapshot.employees[0], fields }, ...snapshot.employees.slice(1)],
    };
    localStorage.setItem(MASTER_DATA_STORAGE_KEY, JSON.stringify(invalid));
    TestBed.resetTestingModule();
    expect(() => createStore()).toThrow(`Stored CREST data in "${MASTER_DATA_STORAGE_KEY}" is invalid.`);

    const malformed = {
      ...invalid,
      employees: [
        { ...invalid.employees[0], fields: { ...fields, createdAt: '2024-02-30T00:00:00.000Z' } },
        ...invalid.employees.slice(1),
      ],
    };
    localStorage.setItem(MASTER_DATA_STORAGE_KEY, JSON.stringify(malformed));
    TestBed.resetTestingModule();
    expect(() => createStore()).toThrow(`Stored CREST data in "${MASTER_DATA_STORAGE_KEY}" is invalid.`);
  });

  function createStore(): LocalStorageMasterDataStore {
    TestBed.configureTestingModule({
      providers: [{ provide: MASTER_DATA_STORAGE, useValue: localStorage }],
    });
    return TestBed.inject(LocalStorageMasterDataStore);
  }
});
