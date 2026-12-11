import { MasterDataStore } from './master-data.store';
import { entityDefinitions, entityKinds, recordStatuses, supportsRecordStatus } from '../domain/master-data';

describe('MasterDataStore', () => {
  it('updates eligible statuses together and rejects invalid batches without partial updates', () => {
    const store = new MasterDataStore();
    const first = store.create('categories', { categoryName: 'First', status: recordStatuses.inactive });
    const second = store.create('categories', { categoryName: 'Second', status: recordStatuses.inactive });
    const untouched = store.create('categories', { categoryName: 'Untouched', status: recordStatuses.active });

    expect(() => store.updateRecordStatuses('categories', [first.id, untouched.id], recordStatuses.active))
      .toThrow('Cannot update record statuses');
    expect(store.list('categories').find((record) => record.id === first.id)).toBe(first);
    expect(() => store.updateRecordStatuses('categories', [first.id, first.id], recordStatuses.active))
      .toThrow('Cannot update record statuses');
    expect(() => store.updateRecordStatuses('categories', [first.id, 'missing'], recordStatuses.active))
      .toThrow('Cannot update record statuses');
    expect(() => store.updateRecordStatuses('packages', ['package-0001'], recordStatuses.inactive))
      .toThrow('Cannot update record statuses');

    store.updateRecordStatuses('categories', [first.id, second.id], recordStatuses.active);
    expect(store.list('categories').find((record) => record.id === first.id)?.fields['status']).toBe('Active');
    expect(store.list('categories').find((record) => record.id === second.id)?.fields['status']).toBe('Active');
    expect(store.list('categories').find((record) => record.id === untouched.id)).toBe(untouched);
  });

  it('identifies only workspaces with editable Active/Inactive statuses', () => {
    expect(entityKinds.filter((kind) => supportsRecordStatus(entityDefinitions[kind]))).toEqual([
      'employees', 'roles', 'permissions', 'drivers', 'vehicles', 'categories',
      'items', 'strains', 'plants', 'locations',
    ]);
  });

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

  it('generates sequential year-based labels and preserves them on update', () => {
    const store = new MasterDataStore();
    const year = new Date().getUTCFullYear();
    const cases = [
      ['plants', 'plantLabel', 'PLT'],
      ['packages', 'packageLabel', 'PKG'],
    ] as const;

    for (const [kind, field, prefix] of cases) {
      const stem = `${prefix}-${year}-`;
      const highest = Math.max(
        0,
        ...store.list(kind)
          .map((record) => String(record.fields[field]))
          .filter((label) => label.startsWith(stem))
          .map((label) => Number(label.slice(stem.length))),
      );
      const created = store.create(kind, { [field]: 'typed by hand' });
      expect(created.fields[field]).toBe(`${stem}${String(highest + 1).padStart(4, '0')}`);
      const updated = store.update(kind, created.id, { ...created.fields, [field]: 'changed' });
      expect(updated.fields[field]).toBe(created.fields[field]);
    }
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
