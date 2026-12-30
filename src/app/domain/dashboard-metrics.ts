import { EntityValue, MasterDataSeed, packageStatuses, tagStatuses } from './master-data';

interface DashboardMetric {
  readonly label: string;
  readonly value: number;
  readonly detail: string;
}

export function getDashboardMetrics(data: MasterDataSeed): readonly DashboardMetric[] {
  const activePackages = data.packages.filter(
    (record) => record.fields['status'] === packageStatuses.active,
  );
  const lowStockPackages = activePackages.filter((record) => {
    const quantity = numericValue(record.fields['quantity']);
    return quantity !== null && quantity <= 20;
  });
  const availableTags = data.tags.filter(
    (record) => record.fields['status'] === tagStatuses.available,
  );

  return [
    { label: 'Active packages', value: activePackages.length, detail: 'Across all locations' },
    {
      label: 'Low quantity',
      value: lowStockPackages.length,
      detail: 'Active packages at 20 units or less',
    },
    { label: 'Available tags', value: availableTags.length, detail: 'Not currently assigned' },
    { label: 'Employees', value: data.employees.length, detail: 'People in this workspace' },
  ];
}

function numericValue(value: EntityValue | undefined): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value !== 'string' || value.trim() === '') {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}
