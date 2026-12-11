import { mockMasterData } from '../data/mock-master-data';
import { buildLocationMap, filterLocationMap } from './location-map';
import { MasterDataSeed } from './master-data';

describe('filterLocationMap', () => {
  const data = {
    ...mockMasterData,
    locations: [
      { id: 'a', fields: { locationName: 'Facility', locationType: 'Facility', parentLocationId: '', status: 'Active' } },
      { id: 'b', fields: { locationName: 'Vault', locationType: 'Storage', parentLocationId: 'a', status: 'Active' } },
    ],
    items: [{ id: 'i1', fields: { itemName: 'Gummies' } }],
    strains: [{ id: 's1', fields: { strainName: 'Garden Haze' } }],
    plants: [{ id: 'p1', fields: { plantLabel: 'PLT-1', strainId: 's1', locationId: 'a', growthStage: 'Seedling', status: 'Active' } }],
    packages: [{ id: 'k1', fields: { packageLabel: 'PKG-1', itemId: 'i1', quantity: 5, unit: 'Each', locationId: 'b', status: 'Active' } }],
  } as MasterDataSeed;
  const layers = { plants: true, packages: true };

  it('keeps the matching branch and only the matching entries', () => {
    const [facility] = filterLocationMap(buildLocationMap(data), 'gummies', layers);

    expect(facility.plants).toHaveLength(0);
    expect(facility.children[0].packages).toHaveLength(1);
    expect(facility.totalPackages).toBe(1);
  });

  it('shows everything inside a matching location and ignores hidden layers', () => {
    const tree = buildLocationMap(data);

    expect(filterLocationMap(tree, 'facility', layers)[0].children).toHaveLength(1);
    expect(filterLocationMap(tree, 'gummies', { plants: true, packages: false })).toEqual([]);
    expect(filterLocationMap(tree, 'nothing here', layers)).toEqual([]);
  });
});

describe('buildLocationMap', () => {
  const location = (id: string, name: string, parentLocationId = '') => ({
    id,
    fields: { locationName: name, locationType: 'Room', parentLocationId, status: 'Active' },
  });

  it('nests locations and rolls up plants and packages', () => {
    const data = {
      ...mockMasterData,
      locations: [location('a', 'Facility'), location('b', 'Vault', 'a')],
      items: [{ id: 'i1', fields: { itemName: 'Flower - 3.5 g' } }],
      strains: [{ id: 's1', fields: { strainName: 'Garden Haze' } }],
      plants: [{ id: 'p1', fields: { plantLabel: 'PLT-1', strainId: 's1', locationId: 'a', growthStage: 'Seedling', status: 'Active' } }],
      packages: [
        { id: 'k1', fields: { packageLabel: 'PKG-1', itemId: 'i1', quantity: 5, unit: 'Each', locationId: 'b', status: 'Active' } },
        { id: 'k2', fields: { packageLabel: 'PKG-2', itemId: 'i1', quantity: 0, unit: 'Each', locationId: 'b', status: 'Finished' } },
      ],
    } as MasterDataSeed;

    const [facility] = buildLocationMap(data);

    expect(facility.children.map((child) => child.name)).toEqual(['Vault']);
    expect(facility.plants[0].strain?.label).toBe('Garden Haze');
    expect(facility.plants[0].status).toBe('Active');
    const [pkg] = facility.children[0].packages;
    expect(facility.children[0].packages).toHaveLength(1);
    expect(pkg).toMatchObject({ quantity: 5, unit: 'Each', status: 'Active' });
    expect(pkg.package).toMatchObject({ kind: 'packages', recordId: 'k1', label: 'PKG-1' });
    expect(pkg.item).toMatchObject({ kind: 'items', recordId: 'i1', label: 'Flower - 3.5 g' });
    expect(facility.totalPlants).toBe(1);
    expect(facility.totalPackages).toBe(1);
  });

  it('keeps locations with cyclic parents visible exactly once', () => {
    const data = {
      ...mockMasterData,
      locations: [location('a', 'A', 'b'), location('b', 'B', 'a')],
    } as MasterDataSeed;

    const names: string[] = [];
    const walk = (nodes: ReturnType<typeof buildLocationMap>): void =>
      nodes.forEach((node) => {
        names.push(node.name);
        walk(node.children);
      });
    walk(buildLocationMap(data));

    expect(names.sort()).toEqual(['A', 'B']);
  });
});
