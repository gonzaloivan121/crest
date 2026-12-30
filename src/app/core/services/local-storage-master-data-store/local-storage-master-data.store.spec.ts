import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { recordStatuses } from '../../../domain/master-data';
import {
  LocalStorageMasterDataStore,
  MASTER_DATA_STORAGE,
  MASTER_DATA_STORAGE_KEY,
} from './local-storage-master-data.store';

describe('LocalStorageMasterDataStore', () => {
  let stored: string | null;
  const storage = {
    getItem: vi.fn((key: string) => (key === MASTER_DATA_STORAGE_KEY ? stored : null)),
    setItem: vi.fn((key: string, value: string) => {
      if (key === MASTER_DATA_STORAGE_KEY) stored = value;
    }),
  };

  beforeEach(() => {
    stored = null;
    storage.getItem.mockClear();
    storage.setItem.mockClear();
    TestBed.configureTestingModule({
      providers: [LocalStorageMasterDataStore, { provide: MASTER_DATA_STORAGE, useValue: storage }],
    });
  });

  it('seeds empty storage and reloads later changes', () => {
    const store = TestBed.inject(LocalStorageMasterDataStore);
    expect(storage.setItem).toHaveBeenCalledWith(MASTER_DATA_STORAGE_KEY, expect.any(String));
    const created = store.create('locations', {
      locationName: 'Stored Room',
      locationType: 'Room',
      status: recordStatuses.active,
    });
    const reloaded = TestBed.runInInjectionContext(() => new LocalStorageMasterDataStore());

    expect(
      reloaded.list('locations').find((record) => record.id === created.id)?.fields['locationName'],
    ).toBe('Stored Room');
  });

  it('surfaces invalid stored data without overwriting it', () => {
    stored = '{"locations":[]}';

    expect(() => TestBed.inject(LocalStorageMasterDataStore)).toThrow('is invalid');
    expect(storage.setItem).not.toHaveBeenCalled();
    expect(stored).toBe('{"locations":[]}');
  });
});
