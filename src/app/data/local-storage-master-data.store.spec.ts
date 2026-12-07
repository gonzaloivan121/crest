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
    firstStore.update('addresses', record.id, {
      ...record.fields,
      city: 'Newark',
    });
    TestBed.resetTestingModule();

    const restoredStore = createStore();
    expect(restoredStore.list('addresses').find((entry) => entry.id === record.id)?.fields['city'])
      .toBe('Newark');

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

  function createStore(): LocalStorageMasterDataStore {
    TestBed.configureTestingModule({
      providers: [{ provide: MASTER_DATA_STORAGE, useValue: localStorage }],
    });
    return TestBed.inject(LocalStorageMasterDataStore);
  }
});
