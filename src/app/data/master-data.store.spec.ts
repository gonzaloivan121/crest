import { MasterDataStore } from './master-data.store';

describe('MasterDataStore', () => {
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
