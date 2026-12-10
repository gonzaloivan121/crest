import { MasterDataStore } from './master-data.store';
import { entityKinds } from '../domain/master-data';

describe('MasterDataStore', () => {
  it('prevents assigning the same plant or package to more than one tag', () => {
    const store = new MasterDataStore();
    for (const [assignedEntity, assignedId] of [['Package', 'package-0001'], ['Plant', 'plant-0001']]) {
      expect(() => store.create('tags', { assignedEntity, assignedId }))
        .toThrow('This record is already assigned to another tag.');
    }

    const tag = store.create('tags', { assignedEntity: 'Package', assignedId: 'package-0002' });
    expect(() => store.update('tags', tag.id, { assignedEntity: 'Package', assignedId: 'package-0001' }))
      .toThrow('This record is already assigned to another tag.');
    expect(store.update('tags', tag.id, { assignedEntity: 'Package', assignedId: 'package-0002' }).id)
      .toBe(tag.id);
    store.update('tags', tag.id, { assignedEntity: '', assignedId: '' });
    expect(store.create('tags', { assignedEntity: 'Package', assignedId: 'package-0002' }).id)
      .not.toBe(tag.id);
  });

  it('provides unique assignments in seeded tags', () => {
    const tags = new MasterDataStore().list('tags');
    const assignments = tags
      .filter((tag) => tag.fields['assignedId'])
      .map((tag) => `${tag.fields['assignedEntity']}:${tag.fields['assignedId']}`);
    expect(new Set(assignments).size).toBe(assignments.length);
  });
  it('assigns sequential 24-digit demo tag numbers and does not reuse a deleted number', () => {
    const store = new MasterDataStore();
    const seeded = store.list('tags').map((record) => String(record.fields['tagId']));
    expect(seeded[0]).toMatch(/^\d{20}0001$/);
    for (let index = 1; index < seeded.length; index++) {
      expect(BigInt(seeded[index])).toBe(BigInt(seeded[index - 1]) + 1n);
    }

    const first = store.create('tags', { tagId: 'forged', status: 'Available' });
    expect(BigInt(String(first.fields['tagId']))).toBe(BigInt(seeded[seeded.length - 1]) + 1n);
    const updated = store.update('tags', first.id, { tagId: 'forged', status: 'Assigned' });
    expect(updated.fields['tagId']).toBe(first.fields['tagId']);
    store.remove('tags', first.id);
    const next = store.create('tags', { status: 'Available' });
    expect(BigInt(String(next.fields['tagId']))).toBe(BigInt(String(first.fields['tagId'])) + 1n);
  });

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

  it('uses unique four-digit IDs for seeded and newly created records', () => {
    const store = new MasterDataStore();
    for (const kind of entityKinds) {
      const ids = store.list(kind).map((record) => record.id);
      expect(ids.every((id) => /^[a-z-]+-\d{4}$/.test(id))).toBe(true);
      expect(new Set(ids).size).toBe(ids.length);
      const created = store.create(kind, {});
      expect(created.id).toMatch(/^[a-z-]+-\d{4}$/);
      expect(ids).not.toContain(created.id);
    }
  });

  it('continues record ID sequences above four digits', () => {
    class LargeSequenceStore extends MasterDataStore {
      protected override loadInitialData() {
        return {
          ...super.loadInitialData(),
          items: [{ id: 'item-9999', fields: {} }],
        };
      }
    }

    const store = new LargeSequenceStore();
    expect(store.create('items', {}).id).toBe('item-10000');
  });

  it('creates, updates, and removes records in the selected collection', () => {
    const store = new MasterDataStore();
    const initialItems = store.list('items').length;
    const record = store.create('items', {
      itemName: 'Test flower',
      categoryId: 'category-0001',
      sku: 'TEST-0001',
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

  it('rejects updates without a creation timestamp and removals of missing records', () => {
    class MissingTimestampStore extends MasterDataStore {
      protected override loadInitialData() {
        return {
          ...super.loadInitialData(),
          items: [{ id: 'item-0001', fields: { itemName: 'Missing timestamp' } }],
        };
      }
    }

    const store = new MissingTimestampStore();
    expect(() => store.update('items', 'item-0001', { itemName: 'Updated' }))
      .toThrow('Missing creation timestamp for items record: item-0001');
    expect(() => store.remove('items', 'missing'))
      .toThrow('Cannot remove missing items record: missing');
  });
});
