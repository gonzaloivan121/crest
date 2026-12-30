import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { recordStatuses } from '../../../domain/master-data';
import { MasterDataStore } from './master-data.store';

describe('MasterDataStore', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [MasterDataStore] });
  });

  it('creates, updates, changes status, and removes a record', () => {
    const store = TestBed.inject(MasterDataStore);
    const initial = store.snapshot();
    const created = store.create('locations', {
      locationName: 'Test Room',
      locationType: 'Room',
      status: recordStatuses.active,
    });

    expect(store.list('locations')).toHaveLength(initial.locations.length + 1);
    expect(initial.locations.some((record) => record.id === created.id)).toBe(false);
    store.update('locations', created.id, { ...created.fields, locationName: 'Updated Room' });
    expect(
      store.list('locations').find((record) => record.id === created.id)?.fields['locationName'],
    ).toBe('Updated Room');
    store.updateRecordStatuses('locations', [created.id], recordStatuses.inactive);
    expect(
      store.list('locations').find((record) => record.id === created.id)?.fields['status'],
    ).toBe(recordStatuses.inactive);
    store.remove('locations', created.id);
    expect(store.list('locations')).toHaveLength(initial.locations.length);
  });

  it('rejects invalid bulk status changes without mutating records', () => {
    const store = TestBed.inject(MasterDataStore);
    const before = store.snapshot();

    expect(() =>
      store.updateRecordStatuses('locations', ['missing'], recordStatuses.inactive),
    ).toThrow('Cannot update record statuses');
    expect(store.snapshot()).toBe(before);
    expect(() => store.remove('locations', 'missing')).toThrow(
      'Cannot remove missing locations record',
    );
  });
});
