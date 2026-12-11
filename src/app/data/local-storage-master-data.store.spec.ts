import { TestBed } from '@angular/core/testing';
import { packageStatuses, transportStatuses } from '../domain/master-data';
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

  it('uses the browser localStorage as the default storage provider', () => {
    expect(TestBed.inject(MASTER_DATA_STORAGE)).toBe(localStorage);
  });

  it('rejects stored tags without a tag label', () => {
    const initial = createStore().snapshot();
    const invalid = {
      ...initial,
      tags: initial.tags.map((tag) => ({ ...tag, fields: { ...tag.fields, tagId: '' } })),
    };
    localStorage.setItem(MASTER_DATA_STORAGE_KEY, JSON.stringify(invalid));
    TestBed.resetTestingModule();
    expect(() => createStore()).toThrow(`Stored CREST data in "${MASTER_DATA_STORAGE_KEY}" is invalid.`);
    expect(JSON.parse(localStorage.getItem(MASTER_DATA_STORAGE_KEY) ?? 'null')).toEqual(invalid);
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

  it('persists transport and package lifecycle changes together', () => {
    const store = createStore();
    const transport = store.create('transports', {
      packageIds: 'package-0001',
      status: transportStatuses.scheduled,
    });
    expect(store.list('packages').find((record) => record.id === 'package-0001')?.fields['status'])
      .toBe(packageStatuses.transporting);
    store.transitionTransports([transport.id], transportStatuses.inProgress);
    TestBed.resetTestingModule();

    let restored = createStore();
    expect(restored.list('transports').find((record) => record.id === transport.id)?.fields['status'])
      .toBe(transportStatuses.inProgress);
    expect(restored.list('packages').find((record) => record.id === 'package-0001')?.fields['status'])
      .toBe(packageStatuses.onHold);

    restored.transitionTransports([transport.id], transportStatuses.cancelled);
    TestBed.resetTestingModule();
    restored = createStore();
    expect(restored.list('transports').find((record) => record.id === transport.id)?.fields['status'])
      .toBe(transportStatuses.cancelled);
    expect(restored.list('packages').find((record) => record.id === 'package-0001')?.fields['status'])
      .toBe(packageStatuses.active);
  });

  it('persists batch status changes', () => {
    const store = createStore();
    const ids = store.list('categories').slice(0, 2).map((record) => record.id);
    store.updateRecordStatuses('categories', ids, 'Inactive');
    TestBed.resetTestingModule();

    expect(createStore().list('categories').filter((record) => ids.includes(record.id))
      .every((record) => record.fields['status'] === 'Inactive')).toBe(true);
  });

  it('persists a package finish date and status', () => {
    const store = createStore();
    const record = store.list('packages').find((item) => item.id === 'package-0001');
    if (!record) throw new Error('Seed package is missing.');
    store.update('packages', record.id, { ...record.fields, quantity: 0 });
    store.finishPackages([record.id]);
    const finished = store.list('packages').find((item) => item.id === record.id);
    TestBed.resetTestingModule();

    expect(createStore().list('packages').find((item) => item.id === record.id)?.fields)
      .toMatchObject({ status: packageStatuses.finished, finishDate: finished?.fields['finishDate'] });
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

  it('rejects malformed record shapes and non-finite field values', () => {
    const snapshot = createStore().snapshot();
    const invalidRecord = {
      ...snapshot,
      employees: [null, ...snapshot.employees.slice(1)],
    };
    localStorage.setItem(MASTER_DATA_STORAGE_KEY, JSON.stringify(invalidRecord));
    TestBed.resetTestingModule();
    expect(() => createStore()).toThrow(`Stored CREST data in "${MASTER_DATA_STORAGE_KEY}" is invalid.`);

    TestBed.resetTestingModule();
    localStorage.removeItem(MASTER_DATA_STORAGE_KEY);
    const valid = createStore().snapshot();
    const invalidValue = {
      ...valid,
      employees: [
        {
          ...valid.employees[0],
          fields: { ...valid.employees[0].fields, extraValue: Number.POSITIVE_INFINITY },
        },
        ...valid.employees.slice(1),
      ],
    };
    localStorage.setItem(MASTER_DATA_STORAGE_KEY, JSON.stringify(invalidValue));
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
