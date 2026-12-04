import { TestBed } from '@angular/core/testing';
import {
  LocalStorageMasterDataStore,
  MASTER_DATA_STORAGE,
  MASTER_DATA_STORAGE_KEY,
} from './local-storage-master-data.store';
import { mockMasterData } from './mock-master-data';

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
      `Stored CREST data in "${MASTER_DATA_STORAGE_KEY}" is invalid or uses an unsupported version.`,
    );
  });

  it('migrates persisted Tag UUID values to Tag IDs without losing the records', () => {
    const legacyData = {
      ...mockMasterData,
      tags: mockMasterData.tags.map((record) => {
        const { tagId, ...fields } = record.fields;
        return {
          ...record,
          fields: { ...fields, tagUuid: `legacy-${tagId}` },
        };
      }),
    };
    localStorage.setItem(
      MASTER_DATA_STORAGE_KEY,
      JSON.stringify({ version: 1, data: legacyData }),
    );

    const store = createStore();
    const migratedTag = store.list('tags').find((record) => record.id === 'tag-001');
    const savedData = JSON.parse(localStorage.getItem(MASTER_DATA_STORAGE_KEY) ?? '{}') as {
      version: number;
    };

    expect(migratedTag?.fields['tagId']).toBe('tag-001');
    expect(migratedTag?.fields['tagUuid']).toBeUndefined();
    expect(savedData.version).toBe(2);
  });

  function createStore(): LocalStorageMasterDataStore {
    TestBed.configureTestingModule({
      providers: [{ provide: MASTER_DATA_STORAGE, useValue: localStorage }],
    });
    return TestBed.inject(LocalStorageMasterDataStore);
  }
});
