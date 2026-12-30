import {
  CrudAction,
  crudActions,
  EntityKind,
  entityKinds,
  growthStageOptions,
  MasterDataRecord,
  packageStatuses,
  recordStatuses,
  strainSpecies,
  tagAssignmentKinds,
  tagStatuses,
  transportStatuses,
  transportTypes,
} from '../domain/master-data';
import { recordId } from './record-id';

function records(
  prefix: string,
  fields: readonly MasterDataRecord['fields'][],
): MasterDataRecord[] {
  return fields.map((values, index) => ({ id: recordId(prefix, index + 1), fields: values }));
}

const permissionRecords: readonly MasterDataRecord[] = entityKinds.flatMap((entityKind) =>
  crudActions.map((action) => ({
    id: permissionId(entityKind, action),
    fields: { entityKind, action, status: recordStatuses.active },
  })),
);

function permissionId(entityKind: EntityKind, action: CrudAction): string {
  const entityIndex = entityKinds.indexOf(entityKind);
  const actionIndex = crudActions.indexOf(action);
  return recordId('permission', entityIndex * crudActions.length + actionIndex + 1);
}

function assignedPermissions(grants: readonly (readonly [EntityKind, CrudAction])[]): string {
  return grants.map(([entityKind, action]) => permissionId(entityKind, action)).join(',');
}

const historicalPackages: readonly MasterDataRecord[] = Array.from({ length: 96 }, (_, index) => {
  const sequence = index + 24;
  const year = 2024 + Math.floor(index / 36);
  const yearlySequence = (index % 36) + 1;
  const itemId = recordId('item', sequence % 4 < 2 ? 1 : 2);
  const status =
    sequence % 17 === 0
      ? packageStatuses.finished
      : sequence % 11 === 0
        ? packageStatuses.onHold
        : recordStatuses.active;

  return {
    id: recordId('package', sequence),
    fields: {
      packageLabel: `PKG-${year}-${String(1000 + yearlySequence).padStart(4, '0')}`,
      itemId,
      strainId: recordId('strain', ((sequence - 1) % 8) + 1),
      quantity: status === packageStatuses.finished ? 0 : ((sequence * 37) % 360) + 12,
      unit: 'Each',
      locationId: recordId('location', ((sequence - 1) % 12) + 1),
      status,
    },
  };
});

const seededTagLabel = (sequence: number): string =>
  `TAG-2026-${String(sequence).padStart(4, '0')}`;

const transports: readonly MasterDataRecord[] = (() => {
  let sequence = 0;

  return Array.from({ length: 36 }, (_, index) => index + 1).reduce<MasterDataRecord[]>(
    (records, oldSequence) => {
      if (oldSequence % 6 === 1) return records;

      sequence += 1;
      const year = 2026 + Math.floor((oldSequence - 1) / 12);
      const departure = new Date(
        Date.UTC(year, (oldSequence - 1) % 12, 10 + (oldSequence % 15), 8 + (oldSequence % 6)),
      );
      const type =
        Object.values(transportTypes)[(oldSequence - 1) % Object.values(transportTypes).length];
      const status =
        oldSequence % 13 === 0
          ? transportStatuses.cancelled
          : oldSequence % 7 === 0
            ? transportStatuses.inProgress
            : transportStatuses.completed;

      records.push({
        id: recordId('transport', sequence),
        fields: {
          transportNumber: `TRA-${year}-${String(sequence).padStart(4, '0')}`,
          type,
          price: type === transportTypes.wholesale ? 0 : 0,
          driverId: recordId('driver', ((sequence - 1) % 2) + 1),
          vehicleId: recordId('vehicle', ((oldSequence - 1) % 8) + 1),
          addressId: recordId('address', ((oldSequence - 1) % 8) + 1),
          estimatedDeparture: departure.toISOString(),
          estimatedArrival: new Date(
            departure.getTime() + ((oldSequence % 5) + 2) * 3_600_000,
          ).toISOString(),
          packageIds: '',
          status,
        },
      });
      return records;
    },
    [],
  );
})();

const mockRecords: Readonly<Record<EntityKind, readonly MasterDataRecord[]>> = {
  employees: records('employee', [
    {
      fullName: 'Jordan Lee',
      agentNumber: 'AGNT1042',
      roleId: recordId('role', 1),
      email: 'jordan.lee@example.test',
      phone: '(609) 555-0142',
      status: recordStatuses.active,
    },
    {
      fullName: 'Morgan Patel',
      agentNumber: 'AGNT1088',
      roleId: recordId('role', 2),
      email: 'morgan.patel@example.test',
      phone: '(609) 555-0188',
      status: recordStatuses.active,
    },
    {
      fullName: 'Casey Rivera',
      agentNumber: 'AGNT1091',
      roleId: recordId('role', 3),
      email: 'casey.rivera@example.test',
      phone: '(609) 555-0191',
      status: recordStatuses.active,
    },
    {
      fullName: 'Riley Chen',
      agentNumber: 'AGNT1114',
      roleId: recordId('role', 4),
      email: 'riley.chen@example.test',
      phone: '(609) 555-0114',
      status: recordStatuses.active,
    },
    {
      fullName: 'Samira Okafor',
      agentNumber: 'AGNT1127',
      roleId: recordId('role', 5),
      email: 'samira.okafor@example.test',
      phone: '(609) 555-0127',
      status: recordStatuses.active,
    },
    {
      fullName: 'Noah Bennett',
      agentNumber: 'AGNT1138',
      roleId: recordId('role', 6),
      email: 'noah.bennett@example.test',
      phone: '(609) 555-0138',
      status: recordStatuses.active,
    },
    {
      fullName: 'Avery Thompson',
      agentNumber: 'AGNT1152',
      roleId: recordId('role', 7),
      email: 'avery.thompson@example.test',
      phone: '(609) 555-0152',
      status: recordStatuses.active,
    },
    {
      fullName: 'Devon Brooks',
      agentNumber: 'AGNT1166',
      roleId: recordId('role', 7),
      email: 'devon.brooks@example.test',
      phone: '(609) 555-0166',
      status: recordStatuses.active,
    },
  ]),
  roles: records('role', [
    {
      roleName: 'System Administrator',
      description: 'Full access to every workspace.',
      permissions: permissionRecords.map((record) => record.id).join(','),
      status: recordStatuses.active,
    },
    {
      roleName: 'Inventory Viewer',
      description: 'Read-only access to package records.',
      permissions: assignedPermissions([['packages', 'Read']]),
      status: recordStatuses.active,
    },
    {
      roleName: 'Compliance Lead',
      description: 'Read access to employee, role, permission, and transport records.',
      permissions: assignedPermissions([
        ['employees', 'Read'],
        ['roles', 'Read'],
        ['permissions', 'Read'],
        ['transports', 'Read'],
      ]),
      status: recordStatuses.active,
    },
    {
      roleName: 'Quality Assurance Technician',
      description: 'Read items and plants, and update packages.',
      permissions: assignedPermissions([
        ['items', 'Read'],
        ['plants', 'Read'],
        ['packages', 'Read'],
        ['packages', 'Update'],
      ]),
      status: recordStatuses.active,
    },
    {
      roleName: 'Distribution Coordinator',
      description: 'Manage transports and read vehicle, driver, and address records.',
      permissions: assignedPermissions([
        ['transports', 'Create'],
        ['transports', 'Read'],
        ['transports', 'Update'],
        ['transports', 'Delete'],
        ['drivers', 'Read'],
        ['vehicles', 'Read'],
        ['addresses', 'Read'],
      ]),
      status: recordStatuses.active,
    },
    {
      roleName: 'Facility Supervisor',
      description: 'Read all workspaces and manage employees and locations.',
      permissions: assignedPermissions([
        ...entityKinds.map((kind) => [kind, 'Read'] as const),
        ['employees', 'Create'],
        ['employees', 'Update'],
        ['locations', 'Create'],
        ['locations', 'Update'],
        ['locations', 'Delete'],
      ]),
      status: recordStatuses.active,
    },
    {
      roleName: 'Driver',
      description: 'View operational records and edit assigned transport status.',
      permissions: assignedPermissions([
        ['transports', 'Read'],
        ['transports', 'Update'],
        ['drivers', 'Read'],
        ['vehicles', 'Read'],
        ['addresses', 'Read'],
        ['packages', 'Read'],
      ]),
      status: recordStatuses.active,
    },
  ]),
  permissions: permissionRecords,
  addresses: records('address', [
    {
      label: 'Garden State Cultivation',
      address1: '1200 Innovation Way',
      address2: 'Building A',
      city: 'Trenton',
      state: 'NJ',
      zipCode: '08608',
    },
    {
      label: 'North Jersey Distribution',
      address1: '85 Commerce Drive',
      address2: '',
      city: 'Newark',
      state: 'NJ',
      zipCode: '07102',
    },
    {
      label: 'Riverfront Processing Annex',
      address1: '42 Foundry Street',
      address2: 'Suite 200',
      city: 'Camden',
      state: 'NJ',
      zipCode: '08102',
    },
    {
      label: 'Pine Barrens Cultivation',
      address1: '18 Cedar Lane',
      address2: '',
      city: 'Hammonton',
      state: 'NJ',
      zipCode: '08037',
    },
    {
      label: 'Central Jersey Wholesale',
      address1: '760 Commerce Parkway',
      address2: 'Unit 4',
      city: 'Edison',
      state: 'NJ',
      zipCode: '08817',
    },
    {
      label: 'Shoreline Retail Partner',
      address1: '205 Boardwalk Avenue',
      address2: '',
      city: 'Asbury Park',
      state: 'NJ',
      zipCode: '07712',
    },
    {
      label: 'Meadowlands Secure Storage',
      address1: '90 Industrial Road',
      address2: 'Dock 3',
      city: 'Carlstadt',
      state: 'NJ',
      zipCode: '07072',
    },
    {
      label: 'South County Receiving',
      address1: '615 Route 40',
      address2: '',
      city: 'Bridgeton',
      state: 'NJ',
      zipCode: '08302',
    },
  ]),
  drivers: records('driver', [
    {
      employeeId: recordId('employee', 7),
      driverLicense: 'NJ-D-236552',
      status: recordStatuses.active,
    },
    {
      employeeId: recordId('employee', 8),
      driverLicense: 'NJ-D-241673',
      status: recordStatuses.active,
    },
  ]),
  vehicles: records('vehicle', [
    {
      make: 'Ford',
      model: 'Transit 250',
      description: 'Cargo van',
      plate: 'NJ T82-KLM',
      vin: 'DEMO-VIN-0001',
      status: recordStatuses.active,
    },
    {
      make: 'Mercedes-Benz',
      model: 'Sprinter',
      description: 'Cargo van',
      plate: 'NJ V41-RST',
      vin: 'DEMO-VIN-0002',
      status: recordStatuses.active,
    },
    {
      make: 'Ram',
      model: 'ProMaster 2500',
      description: 'Cargo van',
      plate: 'NJ R63-HJP',
      vin: 'DEMO-VIN-0003',
      status: recordStatuses.active,
    },
    {
      make: 'Chevrolet',
      model: 'Express 3500',
      description: 'Cargo van',
      plate: 'NJ C28-WQD',
      vin: 'DEMO-VIN-0004',
      status: recordStatuses.active,
    },
    {
      make: 'Ford',
      model: 'Transit Connect',
      description: 'Cargo van',
      plate: 'NJ F19-MXA',
      vin: 'DEMO-VIN-0005',
      status: recordStatuses.active,
    },
    {
      make: 'Isuzu',
      model: 'NPR-HD',
      description: 'Box truck',
      plate: 'NJ I74-BNV',
      vin: 'DEMO-VIN-0006',
      status: recordStatuses.active,
    },
    {
      make: 'Freightliner',
      model: 'M2 106',
      description: 'Box truck',
      plate: 'NJ G55-ZCT',
      vin: 'DEMO-VIN-0007',
      status: recordStatuses.active,
    },
    {
      make: 'Nissan',
      model: 'NV Cargo',
      description: 'Cargo van',
      plate: 'NJ N31-KUR',
      vin: 'DEMO-VIN-0008',
      status: recordStatuses.active,
    },
    {
      make: 'Ford',
      model: 'Transit 350 HD',
      description: 'Cargo van',
      plate: 'NJ F82-JLM',
      vin: 'DEMO-VIN-0009',
      status: recordStatuses.active,
    },
    {
      make: 'Mercedes-Benz',
      model: 'Sprinter 3500',
      description: 'Cargo van',
      plate: 'NJ M47-PRV',
      vin: 'DEMO-VIN-0010',
      status: recordStatuses.inactive,
    },
  ]),
  categories: records('category', [
    {
      categoryName: 'Usable cannabis',
      description: 'Finished and packaged cannabis products.',
      status: recordStatuses.active,
    },
    {
      categoryName: 'Packaging',
      description: 'Containers and compliant product packaging.',
      status: recordStatuses.active,
    },
    {
      categoryName: 'Concentrate',
      description: 'Cannabis concentrates and extracts.',
      status: recordStatuses.active,
    },
    {
      categoryName: 'Edible',
      description: 'Ingestible cannabis products.',
      status: recordStatuses.active,
    },
    {
      categoryName: 'Tincture',
      description: 'Oral liquid cannabis products.',
      status: recordStatuses.active,
    },
    {
      categoryName: 'Topical',
      description: 'Cannabis products intended for topical use.',
      status: recordStatuses.active,
    },
    {
      categoryName: 'Capsule',
      description: 'Capsule-form cannabis products.',
      status: recordStatuses.active,
    },
  ]),
  items: records('item', [
    {
      itemName: 'Flower - 3.5 g',
      categoryId: recordId('category', 1),
      sku: 'FLW-0035',
      price: 35,
      unit: 'Each',
      status: recordStatuses.active,
    },
    {
      itemName: 'Pre-roll - 1 g',
      categoryId: recordId('category', 1),
      sku: 'PRL-0001',
      price: 12,
      unit: 'Each',
      status: recordStatuses.active,
    },
    {
      itemName: 'Child-resistant pouch',
      categoryId: recordId('category', 2),
      sku: 'PKG-CRP1',
      price: 1.25,
      unit: 'Each',
      status: recordStatuses.active,
    },
    {
      itemName: 'Flower - 7 g',
      categoryId: recordId('category', 1),
      sku: 'FLW-0070',
      price: 55,
      unit: 'Each',
      status: recordStatuses.active,
    },
    {
      itemName: 'Pre-roll 5-pack - 0.5 g',
      categoryId: recordId('category', 1),
      sku: 'PRL-0525',
      price: 30,
      unit: 'Each',
      status: recordStatuses.active,
    },
    {
      itemName: 'Live resin cartridge - 0.5 g',
      categoryId: recordId('category', 3),
      sku: 'LRC-0050',
      price: 45,
      unit: 'Each',
      status: recordStatuses.active,
    },
    {
      itemName: 'Gummies - 10 x 10 mg',
      categoryId: recordId('category', 4),
      sku: 'EDB-1010',
      price: 18,
      unit: 'Each',
      status: recordStatuses.active,
    },
    {
      itemName: 'Tincture - 30 ml',
      categoryId: recordId('category', 5),
      sku: 'TNC-0030',
      price: 24,
      unit: 'Milliliters',
      status: recordStatuses.active,
    },
    {
      itemName: 'Infused pre-roll - 1 g',
      categoryId: recordId('category', 1),
      sku: 'IPR-0001',
      price: 16,
      unit: 'Each',
      status: recordStatuses.active,
    },
    {
      itemName: 'Glass jar - 7 g',
      categoryId: recordId('category', 2),
      sku: 'PKG-GJ70',
      price: 3.5,
      unit: 'Each',
      status: recordStatuses.inactive,
    },
    {
      itemName: 'Topical balm - 50 g',
      categoryId: recordId('category', 6),
      sku: 'TOP-0050',
      unit: 'Grams',
      status: recordStatuses.active,
    },
    {
      itemName: 'Capsules - 30 count',
      categoryId: recordId('category', 7),
      sku: 'CAP-0030',
      unit: 'Each',
      status: recordStatuses.active,
    },
  ]),
  strains: records('strain', [
    {
      strainName: 'Garden Haze',
      species: strainSpecies.sativa,
      lineage: 'Citrus lineage',
      status: recordStatuses.active,
    },
    {
      strainName: 'Riverstone Kush',
      species: strainSpecies.indica,
      lineage: 'Earthy lineage',
      status: recordStatuses.active,
    },
    {
      strainName: 'Cedar Balance',
      species: strainSpecies.hybrid,
      sativaPercentage: 50,
      indicaPercentage: 50,
      lineage: 'Balanced hybrid',
      status: recordStatuses.active,
    },
    {
      strainName: 'Blueberry Orchard',
      species: strainSpecies.indica,
      lineage: 'Berry-forward lineage',
      status: recordStatuses.active,
    },
    {
      strainName: 'Lemon Meridian',
      species: strainSpecies.sativa,
      lineage: 'Lemon and pine lineage',
      status: recordStatuses.active,
    },
    {
      strainName: 'Maple Harbor',
      species: strainSpecies.hybrid,
      sativaPercentage: 45,
      indicaPercentage: 55,
      lineage: 'Balanced dessert lineage',
      status: recordStatuses.active,
    },
    {
      strainName: 'Copperfield OG',
      species: strainSpecies.indica,
      lineage: 'Classic OG lineage',
      status: recordStatuses.active,
    },
    {
      strainName: 'Wildflower Mint',
      species: strainSpecies.hybrid,
      sativaPercentage: 60,
      indicaPercentage: 40,
      lineage: 'Mint and floral lineage',
      status: recordStatuses.active,
    },
    {
      strainName: 'Sunrise Clementine',
      species: strainSpecies.sativa,
      lineage: 'Citrus lineage',
      status: recordStatuses.active,
    },
    {
      strainName: 'Old Mill Remedy',
      species: strainSpecies.hybrid,
      sativaPercentage: 35,
      indicaPercentage: 65,
      lineage: 'Herbal lineage',
      status: recordStatuses.inactive,
    },
  ]),
  plants: Array.from({ length: 50 }, (_, index) => {
    const sequence = index + 1;
    const locationSequence = (index % 13) + 2;

    return {
      id: recordId('plant', sequence),
      fields: {
        plantLabel: `PLT-2026-${String(174 + sequence).padStart(4, '0')}`,
        strainId: recordId('strain', (index % 9) + 1),
        locationId: recordId('location', locationSequence),
        growthStage: growthStageOptions[index % growthStageOptions.length],
        status: sequence % 17 === 0 ? recordStatuses.inactive : recordStatuses.active,
      },
    };
  }),
  locations: records('location', [
    {
      locationName: 'Cultivation facility',
      locationType: 'Facility',
      parentLocationId: '',
      status: recordStatuses.active,
    },
    {
      locationName: 'Flower Room 1',
      locationType: 'Room',
      parentLocationId: recordId('location', 1),
      status: recordStatuses.active,
    },
    {
      locationName: 'Secure Storage',
      locationType: 'Storage',
      parentLocationId: recordId('location', 1),
      status: recordStatuses.active,
    },
    {
      locationName: 'Distribution center',
      locationType: 'Facility',
      parentLocationId: '',
      status: recordStatuses.active,
    },
    {
      locationName: 'Flower Room 2',
      locationType: 'Room',
      parentLocationId: recordId('location', 1),
      status: recordStatuses.active,
    },
    {
      locationName: 'Vegetation Room A',
      locationType: 'Room',
      parentLocationId: recordId('location', 1),
      status: recordStatuses.active,
    },
    {
      locationName: 'Vegetation Room B',
      locationType: 'Room',
      parentLocationId: recordId('location', 1),
      status: recordStatuses.active,
    },
    {
      locationName: 'Drying Room 1',
      locationType: 'Room',
      parentLocationId: recordId('location', 1),
      status: recordStatuses.active,
    },
    {
      locationName: 'Curing Vault A',
      locationType: 'Storage',
      parentLocationId: recordId('location', 1),
      status: recordStatuses.active,
    },
    {
      locationName: 'Packaging Suite',
      locationType: 'Room',
      parentLocationId: recordId('location', 1),
      status: recordStatuses.active,
    },
    {
      locationName: 'Finished Goods Cage',
      locationType: 'Storage',
      parentLocationId: recordId('location', 4),
      status: recordStatuses.active,
    },
    {
      locationName: 'Outbound Staging',
      locationType: 'Room',
      parentLocationId: recordId('location', 4),
      status: recordStatuses.active,
    },
    {
      locationName: 'Quarantine Room',
      locationType: 'Room',
      parentLocationId: recordId('location', 1),
      status: recordStatuses.active,
    },
    {
      locationName: 'Quality Sampling Lab',
      locationType: 'Room',
      parentLocationId: recordId('location', 1),
      status: recordStatuses.active,
    },
    {
      locationName: 'Retired Storage Bay',
      locationType: 'Storage',
      parentLocationId: recordId('location', 4),
      status: recordStatuses.inactive,
    },
  ]),
  tags: [
    ...records('tag', [
      {
        tagId: seededTagLabel(1),
        assignedEntity: tagAssignmentKinds.package,
        assignedId: recordId('package', 1),
        status: tagStatuses.assigned,
      },
      {
        tagId: seededTagLabel(2),
        assignedEntity: tagAssignmentKinds.plant,
        assignedId: recordId('plant', 1),
        status: tagStatuses.assigned,
      },
      {
        tagId: seededTagLabel(3),
        assignedEntity: '',
        assignedId: '',
        status: tagStatuses.available,
      },
    ]),
    ...Array.from({ length: 36 }, (_, index) => {
      const sequence = index + 4;
      const isAssigned = sequence % 4 !== 0;
      const isPackage = sequence % 3 !== 0;

      return {
        id: recordId('tag', sequence),
        fields: {
          tagId: seededTagLabel(sequence),
          assignedEntity: isAssigned
            ? isPackage
              ? tagAssignmentKinds.package
              : tagAssignmentKinds.plant
            : '',
          assignedId: isAssigned
            ? isPackage
              ? recordId('package', sequence + 1)
              : recordId('plant', sequence + 1)
            : '',
          status: isAssigned ? tagStatuses.assigned : tagStatuses.available,
        },
      };
    }),
  ],
  packages: [
    ...records('package', [
      {
        packageLabel: 'PKG-2026-0042',
        itemId: recordId('item', 1),
        strainId: recordId('strain', 1),
        quantity: 240,
        unit: 'Each',
        locationId: recordId('location', 3),
        status: recordStatuses.active,
      },
      {
        packageLabel: 'PKG-2026-0043',
        itemId: recordId('item', 2),
        strainId: recordId('strain', 3),
        quantity: 180,
        unit: 'Each',
        locationId: recordId('location', 4),
        status: recordStatuses.active,
      },
      {
        packageLabel: 'PKG-2026-0044',
        itemId: recordId('item', 1),
        strainId: recordId('strain', 2),
        quantity: 0,
        unit: 'Each',
        locationId: recordId('location', 3),
        status: packageStatuses.finished,
      },
      {
        packageLabel: 'PKG-2026-0045',
        itemId: recordId('item', 1),
        strainId: recordId('strain', 3),
        quantity: 96,
        unit: 'Each',
        locationId: recordId('location', 2),
        status: recordStatuses.active,
      },
      {
        packageLabel: 'PKG-2026-0046',
        itemId: recordId('item', 2),
        strainId: recordId('strain', 1),
        quantity: 320,
        unit: 'Each',
        locationId: recordId('location', 3),
        status: recordStatuses.active,
      },
      {
        packageLabel: 'PKG-2026-0047',
        itemId: recordId('item', 1),
        strainId: recordId('strain', 2),
        quantity: 75,
        unit: 'Each',
        locationId: recordId('location', 4),
        status: packageStatuses.onHold,
      },
      {
        packageLabel: 'PKG-2026-0048',
        itemId: recordId('item', 2),
        strainId: recordId('strain', 2),
        quantity: 144,
        unit: 'Each',
        locationId: recordId('location', 3),
        status: recordStatuses.active,
      },
      {
        packageLabel: 'PKG-2026-0049',
        itemId: recordId('item', 1),
        strainId: recordId('strain', 1),
        quantity: 210,
        unit: 'Each',
        locationId: recordId('location', 2),
        status: recordStatuses.active,
      },
      {
        packageLabel: 'PKG-2026-0050',
        itemId: recordId('item', 2),
        strainId: recordId('strain', 3),
        quantity: 48,
        unit: 'Each',
        locationId: recordId('location', 4),
        status: packageStatuses.onHold,
      },
      {
        packageLabel: 'PKG-2026-0051',
        itemId: recordId('item', 1),
        strainId: recordId('strain', 3),
        quantity: 132,
        unit: 'Each',
        locationId: recordId('location', 3),
        status: recordStatuses.active,
      },
      {
        packageLabel: 'PKG-2026-0052',
        itemId: recordId('item', 2),
        strainId: recordId('strain', 1),
        quantity: 264,
        unit: 'Each',
        locationId: recordId('location', 2),
        status: recordStatuses.active,
      },
      {
        packageLabel: 'PKG-2026-0053',
        itemId: recordId('item', 1),
        strainId: recordId('strain', 2),
        quantity: 36,
        unit: 'Each',
        locationId: recordId('location', 4),
        status: recordStatuses.active,
      },
      {
        packageLabel: 'PKG-2026-0054',
        itemId: recordId('item', 2),
        strainId: recordId('strain', 2),
        quantity: 0,
        unit: 'Each',
        locationId: recordId('location', 3),
        status: packageStatuses.finished,
      },
      {
        packageLabel: 'PKG-2026-0055',
        itemId: recordId('item', 1),
        strainId: recordId('strain', 1),
        quantity: 188,
        unit: 'Each',
        locationId: recordId('location', 2),
        status: recordStatuses.active,
      },
      {
        packageLabel: 'PKG-2026-0056',
        itemId: recordId('item', 2),
        strainId: recordId('strain', 3),
        quantity: 92,
        unit: 'Each',
        locationId: recordId('location', 4),
        status: recordStatuses.active,
      },
      {
        packageLabel: 'PKG-2026-0057',
        itemId: recordId('item', 1),
        strainId: recordId('strain', 2),
        quantity: 56,
        unit: 'Each',
        locationId: recordId('location', 3),
        status: packageStatuses.onHold,
      },
      {
        packageLabel: 'PKG-2026-0058',
        itemId: recordId('item', 2),
        strainId: recordId('strain', 1),
        quantity: 156,
        unit: 'Each',
        locationId: recordId('location', 2),
        status: recordStatuses.active,
      },
      {
        packageLabel: 'PKG-2026-0059',
        itemId: recordId('item', 1),
        strainId: recordId('strain', 3),
        quantity: 204,
        unit: 'Each',
        locationId: recordId('location', 4),
        status: recordStatuses.active,
      },
      {
        packageLabel: 'PKG-2026-0060',
        itemId: recordId('item', 2),
        strainId: recordId('strain', 2),
        quantity: 118,
        unit: 'Each',
        locationId: recordId('location', 3),
        status: recordStatuses.active,
      },
      {
        packageLabel: 'PKG-2026-0061',
        itemId: recordId('item', 1),
        strainId: recordId('strain', 1),
        quantity: 68,
        unit: 'Each',
        locationId: recordId('location', 2),
        status: recordStatuses.active,
      },
      {
        packageLabel: 'PKG-2026-0062',
        itemId: recordId('item', 2),
        strainId: recordId('strain', 3),
        quantity: 240,
        unit: 'Each',
        locationId: recordId('location', 4),
        status: recordStatuses.active,
      },
      {
        packageLabel: 'PKG-2026-0063',
        itemId: recordId('item', 1),
        strainId: recordId('strain', 2),
        quantity: 24,
        unit: 'Each',
        locationId: recordId('location', 3),
        status: packageStatuses.onHold,
      },
      {
        packageLabel: 'PKG-2026-0064',
        itemId: recordId('item', 2),
        strainId: recordId('strain', 1),
        quantity: 172,
        unit: 'Each',
        locationId: recordId('location', 2),
        status: recordStatuses.active,
      },
    ]),
    ...historicalPackages,
  ],
  transports: [...transports],
  harvests: records('harvest', [
    {
      harvestLabel: 'HRV-2026-0001',
      plantId: recordId('plant', 4),
      packageId: recordId('package', 1),
      strainId: recordId('strain', 1),
      quantity: 240,
      unit: 'Each',
      locationId: recordId('location', 3),
    },
    {
      harvestLabel: 'HRV-2026-0002',
      plantId: recordId('plant', 8),
      packageId: recordId('package', 2),
      strainId: recordId('strain', 3),
      quantity: 180,
      unit: 'Each',
      locationId: recordId('location', 4),
    },
    {
      harvestLabel: 'HRV-2026-0003',
      plantId: recordId('plant', 12),
      packageId: recordId('package', 4),
      strainId: recordId('strain', 3),
      quantity: 96,
      unit: 'Each',
      locationId: recordId('location', 2),
    },
  ]),
};

const demoTimestamp = '2024-01-01T00:00:00.000Z';

export const mockMasterData = entityKinds.reduce<
  Readonly<Record<EntityKind, readonly MasterDataRecord[]>>
>(
  (data, kind) => ({
    ...data,
    [kind]: mockRecords[kind].map((record) => ({
      ...record,
      fields: {
        ...record.fields,
        ...(kind === 'packages' && record.fields['status'] === packageStatuses.finished
          ? { finishDate: demoTimestamp }
          : {}),
        createdAt: demoTimestamp,
        updatedAt: demoTimestamp,
      },
    })),
  }),
  mockRecords,
);
