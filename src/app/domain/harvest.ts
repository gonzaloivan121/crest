import {
  MasterDataRecord,
  MasterDataSeed,
  growthStageOptions,
  recordStatuses,
  unitOfMeasureOptions,
} from './master-data';

const harvestableGrowthStage = growthStageOptions[2];
export const harvestedGrowthStage = growthStageOptions[3];
export const harvestMaxQuantity = 1_000_000;
export const defaultHarvestUnit = 'Grams';

export interface HarvestEntry {
  readonly plantId: string;
  readonly itemId: string;
  readonly locationId: string;
  readonly quantity: number;
  readonly unit: string;
}

export type HarvestEntryErrors = Partial<Record<keyof HarvestEntry, string>>;

export function isHarvestable(plant: MasterDataRecord): boolean {
  return plant.fields['growthStage'] === harvestableGrowthStage;
}

export function nextSequentialLabels(
  prefix: string,
  year: number,
  existingLabels: readonly string[],
  count: number,
): readonly string[] {
  const stem = `${prefix}-${year}-`;
  const taken = new Set(existingLabels.map((label) => label.trim().toLocaleLowerCase()));
  const greatest = existingLabels.reduce((max, label) => {
    const suffix = label.startsWith(stem) ? /^\d+$/.exec(label.slice(stem.length)) : null;
    return suffix ? Math.max(max, Number(suffix[0])) : max;
  }, 0);

  const labels: string[] = [];
  for (let sequence = greatest + 1; labels.length < count; sequence++) {
    const label = `${stem}${String(sequence).padStart(4, '0')}`;
    if (!taken.has(label.toLocaleLowerCase())) {
      labels.push(label);
    }
  }
  return labels;
}

export function labelsOf(records: readonly MasterDataRecord[], key: string): readonly string[] {
  return records.flatMap((record) => {
    const value = record.fields[key];
    return typeof value === 'string' ? [value] : [];
  });
}

export function validateHarvestEntries(
  entries: readonly HarvestEntry[],
  data: MasterDataSeed,
): readonly HarvestEntryErrors[] {
  const seenPlants = new Set<string>();

  return entries.map((entry) => {
    const errors: { -readonly [Key in keyof HarvestEntry]?: string } = {};
    const plant = data.plants.find((candidate) => candidate.id === entry.plantId);
    if (!plant || !isHarvestable(plant) || seenPlants.has(entry.plantId)) {
      errors.plantId = `Only plants in the ${harvestableGrowthStage} growth stage can be harvested.`;
    }
    seenPlants.add(entry.plantId);

    const item = data.items.find((candidate) => candidate.id === entry.itemId);
    if (!item) {
      errors.itemId = 'Select an item.';
    } else if (item.fields['status'] !== recordStatuses.active) {
      errors.itemId = 'Select an active item.';
    }

    if (!data.locations.some((candidate) => candidate.id === entry.locationId)) {
      errors.locationId = 'Select a location.';
    }

    if (!Number.isFinite(entry.quantity) || entry.quantity <= 0) {
      errors.quantity = 'Enter a weight greater than zero.';
    } else if (entry.quantity > harvestMaxQuantity) {
      errors.quantity = `Enter a weight no greater than ${harvestMaxQuantity.toLocaleString('en-US')}.`;
    }

    if (!unitOfMeasureOptions.some((unit) => unit === entry.unit)) {
      errors.unit = 'Select a unit of measure.';
    }

    return errors;
  });
}

export function hasHarvestErrors(errors: readonly HarvestEntryErrors[]): boolean {
  return errors.some((entry) => Object.keys(entry).length > 0);
}
