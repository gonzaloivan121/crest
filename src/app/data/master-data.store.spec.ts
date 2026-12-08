import { MasterDataStore } from './master-data.store';
import { entityKinds } from '../domain/master-data';

describe('MasterDataStore', () => {
  it('sets timestamps on creation and preserves creation time on update', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-01-02T03:04:05.000Z'));
      const store = new MasterDataStore();
      const record = store.create('items', {
        itemName: 'Test',
        createdAt: 'forged',
        updatedAt: 'forged',
      });
      expect(record.fields['createdAt']).toBe('2026-01-02T03:04:05.000Z');
      expect(record.fields['updatedAt']).toBe('2026-01-02T03:04:05.000Z');

      vi.setSystemTime(new Date('2026-01-03T04:05:06.000Z'));
      const updated = store.update('items', record.id, {
        itemName: 'Updated',
        createdAt: 'forged',
        updatedAt: 'forged',
      });
      expect(updated.fields['createdAt']).toBe(record.fields['createdAt']);
      expect(updated.fields['updatedAt']).toBe('2026-01-03T04:05:06.000Z');
    } finally {
      vi.useRealTimers();
    }
  });

  it('provides timestamps for every seeded record', () => {
    const store = new MasterDataStore();
    for (const kind of entityKinds) {
      for (const record of store.list(kind)) {
        expect(record.fields['createdAt']).toBe('2024-01-01T00:00:00.000Z');
        expect(record.fields['updatedAt']).toBe(record.fields['createdAt']);
      }
    }
  });

  it('creates, updates, and removes records in the selected collection', () => {
    const store = new MasterDataStore();
    const initialItems = store.list('items').length;
    const record = store.create('items', {
      itemName: 'Test flower',
      categoryId: 'category-001',
      sku: 'TEST-001',
      unit: 'Each',
      status: 'Active',
    });

    expect(store.list('items')).toHaveLength(initialItems + 1);
    expect(store.update('items', record.id, { ...record.fields, status: 'Inactive' }).fields['status'])
      .toBe('Inactive');

    store.remove('items', record.id);

    expect(store.list('items')).toHaveLength(initialItems);
  });

  it('reports an explicit error when asked to update a missing record', () => {
    const store = new MasterDataStore();

    expect(() => store.update('items', 'missing', {}))
      .toThrow('Cannot update missing items record: missing');
  });
});
