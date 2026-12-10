import { MasterDataRecord } from './master-data';
import { getDashboardMetrics } from './dashboard-metrics';
import { mockMasterData } from '../data/mock-master-data';

describe('getDashboardMetrics', () => {
  it('counts active low-quantity packages, available tags, and employees', () => {
    const record = (id: string, fields: MasterDataRecord['fields']): MasterDataRecord => ({ id, fields });
    const data = {
      ...mockMasterData,
      packages: [
        record('number', { status: 'Active', quantity: 20 }),
        record('numeric-string', { status: 'Active', quantity: '5' }),
        record('empty', { status: 'Active', quantity: '' }),
        record('whitespace', { status: 'Active', quantity: ' ' }),
        record('invalid', { status: 'Active', quantity: 'unknown' }),
        record('infinite', { status: 'Active', quantity: 'Infinity' }),
        record('nan', { status: 'Active', quantity: Number.NaN }),
        record('too-high', { status: 'Active', quantity: 21 }),
        record('inactive', { status: 'Inactive', quantity: 1 }),
      ],
      tags: [
        record('available', { status: 'Available' }),
        record('assigned', { status: 'Assigned' }),
      ],
      employees: [
        record('employee-1', {}),
        record('employee-2', {}),
      ],
    };

    expect(getDashboardMetrics(data)).toEqual([
      { label: 'Active packages', value: 8, detail: 'Across all locations' },
      { label: 'Low quantity', value: 2, detail: 'Active packages at 20 units or less' },
      { label: 'Available tags', value: 1, detail: 'Not currently assigned' },
      { label: 'Employees', value: 2, detail: 'People in this workspace' },
    ]);
  });
});
