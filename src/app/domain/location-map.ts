import {
  EntityKind,
  EntityValue,
  getEntityRecordPreview,
  MasterDataRecord,
  MasterDataSeed,
  packageStatuses,
  recordStatuses,
  EntityReferencePreview,
} from './master-data';

interface LocationMapReference {
  readonly kind: EntityKind;
  readonly recordId: string;
  readonly label: string;
  readonly preview: EntityReferencePreview;
}

export interface LocationMapPlant {
  readonly id: string;
  readonly plant: LocationMapReference;
  readonly strain: LocationMapReference | null;
  readonly growthStage: string;
  readonly status: string;
}

export interface LocationMapPackage {
  readonly id: string;
  readonly package: LocationMapReference;
  readonly item: LocationMapReference | null;
  readonly quantity: number;
  readonly unit: string;
  readonly status: string;
}

export interface LocationMapNode {
  readonly id: string;
  readonly name: string;
  readonly type: string;
  readonly inactive: boolean;
  readonly children: readonly LocationMapNode[];
  readonly plants: readonly LocationMapPlant[];
  readonly packages: readonly LocationMapPackage[];
  readonly totalPlants: number;
  readonly totalPackages: number;
  readonly reference: LocationMapReference;
}

const absentPackageStatuses: readonly string[] = [
  packageStatuses.finished,
  packageStatuses.transported,
];

export function buildLocationMap(data: MasterDataSeed): readonly LocationMapNode[] {
  const locationIds = new Set(data.locations.map((location) => location.id));
  const strains = new Map(data.strains.map((record) => [record.id, record]));
  const items = new Map(data.items.map((record) => [record.id, record]));
  const toReference = (kind: EntityKind, record: MasterDataRecord): LocationMapReference => {
    const preview = getEntityRecordPreview(kind, record, data);
    return { kind, recordId: record.id, label: preview.label, preview };
  };
  const lookup = (
    kind: EntityKind,
    records: ReadonlyMap<string, MasterDataRecord>,
    id: EntityValue | undefined,
  ) => {
    const record = records.get(text(id));
    return record ? toReference(kind, record) : null;
  };

  const plantsByLocation = groupByLocation(data.plants, (plant): LocationMapPlant => ({
    id: plant.id,
    plant: toReference('plants', plant),
    strain: lookup('strains', strains, plant.fields['strainId']),
    growthStage: text(plant.fields['growthStage']),
    status: text(plant.fields['status']),
  }));
  const packagesByLocation = groupByLocation(
    data.packages.filter(
      (record) => !absentPackageStatuses.includes(text(record.fields['status'])),
    ),
    (record): LocationMapPackage => ({
      id: record.id,
      package: toReference('packages', record),
      item: lookup('items', items, record.fields['itemId']),
      quantity: Number(record.fields['quantity']) || 0,
      unit: text(record.fields['unit']),
      status: text(record.fields['status']),
    }),
  );
  const childrenByParent = new Map<string, MasterDataRecord[]>();
  const roots: MasterDataRecord[] = [];
  for (const location of data.locations) {
    const parentId = text(location.fields['parentLocationId']);
    if (parentId && parentId !== location.id && locationIds.has(parentId)) {
      childrenByParent.set(parentId, [...(childrenByParent.get(parentId) ?? []), location]);
    } else {
      roots.push(location);
    }
  }

  const visited = new Set<string>();
  const build = (location: MasterDataRecord): LocationMapNode => {
    visited.add(location.id);
    const children = (childrenByParent.get(location.id) ?? [])
      .filter((child) => !visited.has(child.id))
      .map(build);
    const plants = plantsByLocation.get(location.id) ?? [];
    const packages = packagesByLocation.get(location.id) ?? [];
    return {
      id: location.id,
      reference: toReference('locations', location),
      name: text(location.fields['locationName']) || location.id,
      type: text(location.fields['locationType']),
      inactive: location.fields['status'] === recordStatuses.inactive,
      children,
      plants,
      packages,
      totalPlants: plants.length + children.reduce((sum, child) => sum + child.totalPlants, 0),
      totalPackages:
        packages.length + children.reduce((sum, child) => sum + child.totalPackages, 0),
    };
  };

  const tree = roots.map(build);
  // Locations that only reference each other as parents are unreachable from a root.
  for (const location of data.locations) {
    if (!visited.has(location.id)) {
      tree.push(build(location));
    }
  }
  return tree;
}

export function filterLocationMap(
  nodes: readonly LocationMapNode[],
  query: string,
  layers: { readonly plants: boolean; readonly packages: boolean },
): readonly LocationMapNode[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) {
    return nodes;
  }
  const matches = (...values: readonly (string | number | undefined)[]): boolean => {
    const haystack = values.join(' ').toLowerCase();
    return terms.every((term) => haystack.includes(term));
  };

  const select = <T>(
    entries: readonly T[],
    enabled: boolean,
    selfMatched: boolean,
    entryMatches: (entry: T) => boolean,
  ): readonly T[] => {
    if (!enabled) {
      return [];
    }
    return selfMatched ? entries : entries.filter(entryMatches);
  };

  const filterNode = (node: LocationMapNode, ancestorMatched: boolean): LocationMapNode | null => {
    const selfMatched = ancestorMatched || matches(node.name, node.type);
    const plants = select(node.plants, layers.plants, selfMatched, (plant) =>
      matches(plant.plant.label, plant.strain?.label, plant.growthStage, plant.status),
    );
    const packages = select(node.packages, layers.packages, selfMatched, (pkg) =>
      matches(pkg.package.label, pkg.item?.label, pkg.quantity, pkg.unit, pkg.status),
    );
    const children = node.children
      .map((child) => filterNode(child, selfMatched))
      .filter((child): child is LocationMapNode => child !== null);
    if (!selfMatched && plants.length === 0 && packages.length === 0 && children.length === 0) {
      return null;
    }
    return {
      ...node,
      plants,
      packages,
      children,
      totalPlants: plants.length + children.reduce((sum, child) => sum + child.totalPlants, 0),
      totalPackages:
        packages.length + children.reduce((sum, child) => sum + child.totalPackages, 0),
    };
  };

  return nodes
    .map((node) => filterNode(node, false))
    .filter((node): node is LocationMapNode => node !== null);
}

function groupByLocation<T>(
  records: readonly MasterDataRecord[],
  toEntry: (record: MasterDataRecord) => T,
): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const record of records) {
    const locationId = text(record.fields['locationId']);
    groups.set(locationId, [...(groups.get(locationId) ?? []), toEntry(record)]);
  }
  return groups;
}

function text(value: EntityValue | undefined): string {
  return value === undefined ? '' : String(value);
}
