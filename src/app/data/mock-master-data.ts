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
} from '../domain/master-data';
import { seededDemoTagNumber } from './demo-tag-number';

const permissionRecords: readonly MasterDataRecord[] = entityKinds.flatMap(
  (entityKind, entityIndex) =>
    crudActions.map((action, actionIndex) => ({
      id: `permission-${String(entityIndex * crudActions.length + actionIndex + 1).padStart(3, '0')}`,
      fields: { entityKind, action, status: recordStatuses.active },
    })),
);

function permissionId(entityKind: EntityKind, action: CrudAction): string {
  const entityIndex = entityKinds.indexOf(entityKind);
  const actionIndex = crudActions.indexOf(action);
  return `permission-${String(entityIndex * crudActions.length + actionIndex + 1).padStart(3, '0')}`;
}

function assignedPermissions(grants: readonly (readonly [EntityKind, CrudAction])[]): string {
  return grants.map(([entityKind, action]) => permissionId(entityKind, action)).join(',');
}

const historicalPackages: readonly MasterDataRecord[] = Array.from(
  { length: 96 },
  (_, index) => {
    const sequence = index + 24;
    const year = 2024 + Math.floor(index / 36);
    const yearlySequence = (index % 36) + 1;
    const itemId = sequence % 4 < 2 ? 'item-001' : 'item-002';
    const status =
      sequence % 17 === 0 ? packageStatuses.finished : sequence % 11 === 0 ? packageStatuses.onHold : recordStatuses.active;

    return {
      id: `package-${String(sequence).padStart(3, '0')}`,
      fields: {
        packageLabel: `PKG-${year}-${String(1000 + yearlySequence).padStart(4, '0')}`,
        itemId,
        strainId: `strain-${String(((sequence - 1) % 8) + 1).padStart(3, '0')}`,
        quantity: status === packageStatuses.finished ? 0 : (sequence * 37) % 360 + 12,
        unit: 'Each',
        locationId: `location-${String(((sequence - 1) % 12) + 1).padStart(3, '0')}`,
        status,
      },
    };
  },
);

const historicalTransports: readonly MasterDataRecord[] = Array.from(
  { length: 36 },
  (_, index) => {
    const sequence = index + 4;
    const year = 2024 + Math.floor(index / 12);
    const status =
      sequence % 13 === 0
        ? transportStatuses.cancelled
        : sequence % 7 === 0
          ? transportStatuses.inProgress
          : transportStatuses.completed;

    return {
      id: `transport-${String(sequence).padStart(3, '0')}`,
      fields: {
        transportNumber: `TR-${year}-${String(1000 + sequence).padStart(4, '0')}`,
        driverId: `driver-${String(((sequence - 1) % 10) + 1).padStart(3, '0')}`,
        vehicleId: `vehicle-${String(((sequence - 1) % 8) + 1).padStart(3, '0')}`,
        addressId: `address-${String(((sequence - 1) % 8) + 1).padStart(3, '0')}`,
        status,
      },
    };
  },
);

const mockRecords: Readonly<Record<EntityKind, readonly MasterDataRecord[]>> = {
  employees: [
    { id: 'employee-001', fields: { fullName: 'Jordan Lee', agentNumber: 'AGNT1042', roleId: 'role-001', email: 'jordan.lee@example.test', phone: '(609) 555-0142', status: recordStatuses.active } },
    { id: 'employee-002', fields: { fullName: 'Morgan Patel', agentNumber: 'AGNT1088', roleId: 'role-002', email: 'morgan.patel@example.test', phone: '(609) 555-0188', status: recordStatuses.active } },
    { id: 'employee-003', fields: { fullName: 'Casey Rivera', agentNumber: 'AGNT1091', roleId: 'role-003', email: 'casey.rivera@example.test', phone: '(609) 555-0191', status: recordStatuses.active } },
    { id: 'employee-004', fields: { fullName: 'Riley Chen', agentNumber: 'AGNT1114', roleId: 'role-004', email: 'riley.chen@example.test', phone: '(609) 555-0114', status: recordStatuses.active } },
    { id: 'employee-005', fields: { fullName: 'Samira Okafor', agentNumber: 'AGNT1127', roleId: 'role-005', email: 'samira.okafor@example.test', phone: '(609) 555-0127', status: recordStatuses.active } },
    { id: 'employee-006', fields: { fullName: 'Noah Bennett', agentNumber: 'AGNT1138', roleId: 'role-006', email: 'noah.bennett@example.test', phone: '(609) 555-0138', status: recordStatuses.active } },
    { id: 'employee-007', fields: { fullName: 'Avery Thompson', agentNumber: 'AGNT1152', roleId: 'role-001', email: 'avery.thompson@example.test', phone: '(609) 555-0152', status: recordStatuses.active } },
    { id: 'employee-008', fields: { fullName: 'Devon Brooks', agentNumber: 'AGNT1166', roleId: 'role-002', email: 'devon.brooks@example.test', phone: '(609) 555-0166', status: recordStatuses.active } },
    { id: 'employee-009', fields: { fullName: 'Emerson Diaz', agentNumber: 'AGNT1179', roleId: 'role-003', email: 'emerson.diaz@example.test', phone: '(609) 555-0179', status: recordStatuses.active } },
    { id: 'employee-010', fields: { fullName: 'Finley Morgan', agentNumber: 'AGNT1193', roleId: 'role-004', email: 'finley.morgan@example.test', phone: '(609) 555-0193', status: recordStatuses.active } },
    { id: 'employee-011', fields: { fullName: 'Harper Singh', agentNumber: 'AGNT1205', roleId: 'role-005', email: 'harper.singh@example.test', phone: '(609) 555-0205', status: recordStatuses.active } },
    { id: 'employee-012', fields: { fullName: 'Quinn Foster', agentNumber: 'AGNT1218', roleId: 'role-006', email: 'quinn.foster@example.test', phone: '(609) 555-0218', status: recordStatuses.active } },
    { id: 'employee-013', fields: { fullName: 'Taylor Greene', agentNumber: 'AGNT1231', roleId: 'role-001', email: 'taylor.greene@example.test', phone: '(609) 555-0231', status: recordStatuses.active } },
    { id: 'employee-014', fields: { fullName: 'Jamie Park', agentNumber: 'AGNT1244', roleId: 'role-002', email: 'jamie.park@example.test', phone: '(609) 555-0244', status: recordStatuses.active } },
    { id: 'employee-015', fields: { fullName: 'Cameron Price', agentNumber: 'AGNT1257', roleId: 'role-003', email: 'cameron.price@example.test', phone: '(609) 555-0257', status: recordStatuses.active } },
    { id: 'employee-016', fields: { fullName: 'Alexis Ward', agentNumber: 'AGNT1270', roleId: 'role-004', email: 'alexis.ward@example.test', phone: '(609) 555-0270', status: recordStatuses.inactive } },
    { id: 'employee-017', fields: { fullName: 'Rowan Ellis', agentNumber: 'AGNT1283', roleId: 'role-005', email: 'rowan.ellis@example.test', phone: '(609) 555-0283', status: recordStatuses.active } },
    { id: 'employee-018', fields: { fullName: 'Skylar James', agentNumber: 'AGNT1296', roleId: 'role-006', email: 'skylar.james@example.test', phone: '(609) 555-0296', status: recordStatuses.active } },
  ],
  roles: [
    { id: 'role-001', fields: { roleName: 'System Administrator', description: 'Full access to every workspace.', permissions: permissionRecords.map((record) => record.id).join(','), status: recordStatuses.active } },
    { id: 'role-002', fields: { roleName: 'Inventory Viewer', description: 'Read-only access to package records.', permissions: assignedPermissions([['packages', 'Read']]), status: recordStatuses.active } },
    { id: 'role-003', fields: { roleName: 'Compliance Lead', description: 'Read access to employee, role, permission, and transport records.', permissions: assignedPermissions([['employees', 'Read'], ['roles', 'Read'], ['permissions', 'Read'], ['transports', 'Read']]), status: recordStatuses.active } },
    { id: 'role-004', fields: { roleName: 'Quality Assurance Technician', description: 'Read items and plants, and update packages.', permissions: assignedPermissions([['items', 'Read'], ['plants', 'Read'], ['packages', 'Read'], ['packages', 'Update']]), status: recordStatuses.active } },
    { id: 'role-005', fields: { roleName: 'Distribution Coordinator', description: 'Manage transports and read vehicle, driver, and address records.', permissions: assignedPermissions([['transports', 'Create'], ['transports', 'Read'], ['transports', 'Update'], ['transports', 'Delete'], ['drivers', 'Read'], ['vehicles', 'Read'], ['addresses', 'Read']]), status: recordStatuses.active } },
    { id: 'role-006', fields: { roleName: 'Facility Supervisor', description: 'Read all workspaces and manage employees and locations.', permissions: assignedPermissions([...entityKinds.map((kind) => [kind, 'Read'] as const), ['employees', 'Create'], ['employees', 'Update'], ['locations', 'Create'], ['locations', 'Update'], ['locations', 'Delete']]), status: recordStatuses.active } },
  ],
  permissions: permissionRecords,
  addresses: [
    { id: 'address-001', fields: { label: 'Garden State Cultivation', address1: '1200 Innovation Way', address2: 'Building A', city: 'Trenton', state: 'NJ', postalCode: '08608' } },
    { id: 'address-002', fields: { label: 'North Jersey Distribution', address1: '85 Commerce Drive', address2: '', city: 'Newark', state: 'NJ', postalCode: '07102' } },
    { id: 'address-003', fields: { label: 'Riverfront Processing Annex', address1: '42 Foundry Street', address2: 'Suite 200', city: 'Camden', state: 'NJ', postalCode: '08102' } },
    { id: 'address-004', fields: { label: 'Pine Barrens Cultivation', address1: '18 Cedar Lane', address2: '', city: 'Hammonton', state: 'NJ', postalCode: '08037' } },
    { id: 'address-005', fields: { label: 'Central Jersey Wholesale', address1: '760 Commerce Parkway', address2: 'Unit 4', city: 'Edison', state: 'NJ', postalCode: '08817' } },
    { id: 'address-006', fields: { label: 'Shoreline Retail Partner', address1: '205 Boardwalk Avenue', address2: '', city: 'Asbury Park', state: 'NJ', postalCode: '07712' } },
    { id: 'address-007', fields: { label: 'Meadowlands Secure Storage', address1: '90 Industrial Road', address2: 'Dock 3', city: 'Carlstadt', state: 'NJ', postalCode: '07072' } },
    { id: 'address-008', fields: { label: 'South County Receiving', address1: '615 Route 40', address2: '', city: 'Bridgeton', state: 'NJ', postalCode: '08302' } },
  ],
  drivers: [
    { id: 'driver-001', fields: { employeeId: 'employee-001', driverLicense: 'NJ-D-204815', status: recordStatuses.active } },
    { id: 'driver-002', fields: { employeeId: 'employee-002', driverLicense: 'NJ-D-198402', status: recordStatuses.active } },
    { id: 'driver-003', fields: { employeeId: 'employee-003', driverLicense: 'NJ-D-217604', status: recordStatuses.active } },
    { id: 'driver-004', fields: { employeeId: 'employee-004', driverLicense: 'NJ-D-220317', status: recordStatuses.active } },
    { id: 'driver-005', fields: { employeeId: 'employee-005', driverLicense: 'NJ-D-225981', status: recordStatuses.active } },
    { id: 'driver-006', fields: { employeeId: 'employee-006', driverLicense: 'NJ-D-231406', status: recordStatuses.active } },
    { id: 'driver-007', fields: { employeeId: 'employee-007', driverLicense: 'NJ-D-236552', status: recordStatuses.active } },
    { id: 'driver-008', fields: { employeeId: 'employee-008', driverLicense: 'NJ-D-241673', status: recordStatuses.active } },
    { id: 'driver-009', fields: { employeeId: 'employee-009', driverLicense: 'NJ-D-248809', status: recordStatuses.inactive } },
    { id: 'driver-010', fields: { employeeId: 'employee-010', driverLicense: 'NJ-D-253118', status: recordStatuses.active } },
  ],
  vehicles: [
    { id: 'vehicle-001', fields: { make: 'Ford', model: 'Transit 250', description: 'Cargo van', plate: 'NJ T82-KLM', vin: 'DEMO-VIN-0001', status: recordStatuses.active } },
    { id: 'vehicle-002', fields: { make: 'Mercedes-Benz', model: 'Sprinter', description: 'Cargo van', plate: 'NJ V41-RST', vin: 'DEMO-VIN-0002', status: recordStatuses.active } },
    { id: 'vehicle-003', fields: { make: 'Ram', model: 'ProMaster 2500', description: 'Cargo van', plate: 'NJ R63-HJP', vin: 'DEMO-VIN-0003', status: recordStatuses.active } },
    { id: 'vehicle-004', fields: { make: 'Chevrolet', model: 'Express 3500', description: 'Cargo van', plate: 'NJ C28-WQD', vin: 'DEMO-VIN-0004', status: recordStatuses.active } },
    { id: 'vehicle-005', fields: { make: 'Ford', model: 'Transit Connect', description: 'Cargo van', plate: 'NJ F19-MXA', vin: 'DEMO-VIN-0005', status: recordStatuses.active } },
    { id: 'vehicle-006', fields: { make: 'Isuzu', model: 'NPR-HD', description: 'Box truck', plate: 'NJ I74-BNV', vin: 'DEMO-VIN-0006', status: recordStatuses.active } },
    { id: 'vehicle-007', fields: { make: 'Freightliner', model: 'M2 106', description: 'Box truck', plate: 'NJ G55-ZCT', vin: 'DEMO-VIN-0007', status: recordStatuses.active } },
    { id: 'vehicle-008', fields: { make: 'Nissan', model: 'NV Cargo', description: 'Cargo van', plate: 'NJ N31-KUR', vin: 'DEMO-VIN-0008', status: recordStatuses.active } },
    { id: 'vehicle-009', fields: { make: 'Ford', model: 'Transit 350 HD', description: 'Cargo van', plate: 'NJ F82-JLM', vin: 'DEMO-VIN-0009', status: recordStatuses.active } },
    { id: 'vehicle-010', fields: { make: 'Mercedes-Benz', model: 'Sprinter 3500', description: 'Cargo van', plate: 'NJ M47-PRV', vin: 'DEMO-VIN-0010', status: recordStatuses.inactive } },
  ],
  categories: [
    { id: 'category-001', fields: { categoryName: 'Usable cannabis', description: 'Finished and packaged cannabis products.', status: recordStatuses.active } },
    { id: 'category-002', fields: { categoryName: 'Packaging', description: 'Containers and compliant product packaging.', status: recordStatuses.active } },
    { id: 'category-003', fields: { categoryName: 'Concentrate', description: 'Cannabis concentrates and extracts.', status: recordStatuses.active } },
    { id: 'category-004', fields: { categoryName: 'Edible', description: 'Ingestible cannabis products.', status: recordStatuses.active } },
    { id: 'category-005', fields: { categoryName: 'Tincture', description: 'Oral liquid cannabis products.', status: recordStatuses.active } },
    { id: 'category-006', fields: { categoryName: 'Topical', description: 'Cannabis products intended for topical use.', status: recordStatuses.active } },
    { id: 'category-007', fields: { categoryName: 'Capsule', description: 'Capsule-form cannabis products.', status: recordStatuses.active } },
  ],
  items: [
    { id: 'item-001', fields: { itemName: 'Flower - 3.5 g', categoryId: 'category-001', sku: 'FLW-0035', unit: 'Each', status: recordStatuses.active } },
    { id: 'item-002', fields: { itemName: 'Pre-roll - 1 g', categoryId: 'category-001', sku: 'PRL-0001', unit: 'Each', status: recordStatuses.active } },
    { id: 'item-003', fields: { itemName: 'Child-resistant pouch', categoryId: 'category-002', sku: 'PKG-CRP1', unit: 'Each', status: recordStatuses.active } },
    { id: 'item-004', fields: { itemName: 'Flower - 7 g', categoryId: 'category-001', sku: 'FLW-0070', unit: 'Each', status: recordStatuses.active } },
    { id: 'item-005', fields: { itemName: 'Pre-roll 5-pack - 0.5 g', categoryId: 'category-001', sku: 'PRL-0525', unit: 'Each', status: recordStatuses.active } },
    { id: 'item-006', fields: { itemName: 'Live resin cartridge - 0.5 g', categoryId: 'category-003', sku: 'LRC-0050', unit: 'Each', status: recordStatuses.active } },
    { id: 'item-007', fields: { itemName: 'Gummies - 10 x 10 mg', categoryId: 'category-004', sku: 'EDB-1010', unit: 'Each', status: recordStatuses.active } },
    { id: 'item-008', fields: { itemName: 'Tincture - 30 ml', categoryId: 'category-005', sku: 'TNC-0030', unit: 'Milliliters', status: recordStatuses.active } },
    { id: 'item-009', fields: { itemName: 'Infused pre-roll - 1 g', categoryId: 'category-001', sku: 'IPR-0001', unit: 'Each', status: recordStatuses.active } },
    { id: 'item-010', fields: { itemName: 'Glass jar - 7 g', categoryId: 'category-002', sku: 'PKG-GJ70', unit: 'Each', status: recordStatuses.inactive } },
    { id: 'item-011', fields: { itemName: 'Topical balm - 50 g', categoryId: 'category-006', sku: 'TOP-0050', unit: 'Grams', status: recordStatuses.active } },
    { id: 'item-012', fields: { itemName: 'Capsules - 30 count', categoryId: 'category-007', sku: 'CAP-0030', unit: 'Each', status: recordStatuses.active } },
  ],
  strains: [
    { id: 'strain-001', fields: { strainName: 'Garden Haze', species: strainSpecies.sativa, lineage: 'Citrus lineage', status: recordStatuses.active } },
    { id: 'strain-002', fields: { strainName: 'Riverstone Kush', species: strainSpecies.indica, lineage: 'Earthy lineage', status: recordStatuses.active } },
    { id: 'strain-003', fields: { strainName: 'Cedar Balance', species: strainSpecies.hybrid, sativaPercentage: 50, indicaPercentage: 50, lineage: 'Balanced hybrid', status: recordStatuses.active } },
    { id: 'strain-004', fields: { strainName: 'Blueberry Orchard', species: strainSpecies.indica, lineage: 'Berry-forward lineage', status: recordStatuses.active } },
    { id: 'strain-005', fields: { strainName: 'Lemon Meridian', species: strainSpecies.sativa, lineage: 'Lemon and pine lineage', status: recordStatuses.active } },
    { id: 'strain-006', fields: { strainName: 'Maple Harbor', species: strainSpecies.hybrid, sativaPercentage: 45, indicaPercentage: 55, lineage: 'Balanced dessert lineage', status: recordStatuses.active } },
    { id: 'strain-007', fields: { strainName: 'Copperfield OG', species: strainSpecies.indica, lineage: 'Classic OG lineage', status: recordStatuses.active } },
    { id: 'strain-008', fields: { strainName: 'Wildflower Mint', species: strainSpecies.hybrid, sativaPercentage: 60, indicaPercentage: 40, lineage: 'Mint and floral lineage', status: recordStatuses.active } },
    { id: 'strain-009', fields: { strainName: 'Sunrise Clementine', species: strainSpecies.sativa, lineage: 'Citrus lineage', status: recordStatuses.active } },
    { id: 'strain-010', fields: { strainName: 'Old Mill Remedy', species: strainSpecies.hybrid, sativaPercentage: 35, indicaPercentage: 65, lineage: 'Herbal lineage', status: recordStatuses.inactive } },
  ],
  plants: Array.from({ length: 50 }, (_, index) => {
    const sequence = index + 1;
    const locationSequence = (index % 13) + 2;

    return {
      id: `plant-${String(sequence).padStart(3, '0')}`,
      fields: {
        plantLabel: `PLT-2026-${String(174 + sequence).padStart(4, '0')}`,
        strainId: `strain-${String((index % 9) + 1).padStart(3, '0')}`,
        locationId: `location-${String(locationSequence).padStart(3, '0')}`,
        growthStage: growthStageOptions[index % growthStageOptions.length],
        status: sequence % 17 === 0 ? recordStatuses.inactive : recordStatuses.active,
      },
    };

  }),
  locations: [
    { id: 'location-001', fields: { locationName: 'Cultivation facility', locationType: 'Facility', parentLocationId: '', status: recordStatuses.active } },
    { id: 'location-002', fields: { locationName: 'Flower Room 1', locationType: 'Room', parentLocationId: 'location-001', status: recordStatuses.active } },
    { id: 'location-003', fields: { locationName: 'Secure Storage', locationType: 'Storage', parentLocationId: 'location-001', status: recordStatuses.active } },
    { id: 'location-004', fields: { locationName: 'Distribution center', locationType: 'Facility', parentLocationId: '', status: recordStatuses.active } },
    { id: 'location-005', fields: { locationName: 'Flower Room 2', locationType: 'Room', parentLocationId: 'location-001', status: recordStatuses.active } },
    { id: 'location-006', fields: { locationName: 'Vegetation Room A', locationType: 'Room', parentLocationId: 'location-001', status: recordStatuses.active } },
    { id: 'location-007', fields: { locationName: 'Vegetation Room B', locationType: 'Room', parentLocationId: 'location-001', status: recordStatuses.active } },
    { id: 'location-008', fields: { locationName: 'Drying Room 1', locationType: 'Room', parentLocationId: 'location-001', status: recordStatuses.active } },
    { id: 'location-009', fields: { locationName: 'Curing Vault A', locationType: 'Storage', parentLocationId: 'location-001', status: recordStatuses.active } },
    { id: 'location-010', fields: { locationName: 'Packaging Suite', locationType: 'Room', parentLocationId: 'location-001', status: recordStatuses.active } },
    { id: 'location-011', fields: { locationName: 'Finished Goods Cage', locationType: 'Storage', parentLocationId: 'location-004', status: recordStatuses.active } },
    { id: 'location-012', fields: { locationName: 'Outbound Staging', locationType: 'Room', parentLocationId: 'location-004', status: recordStatuses.active } },
    { id: 'location-013', fields: { locationName: 'Quarantine Room', locationType: 'Room', parentLocationId: 'location-001', status: recordStatuses.active } },
    { id: 'location-014', fields: { locationName: 'Quality Sampling Lab', locationType: 'Room', parentLocationId: 'location-001', status: recordStatuses.active } },
    { id: 'location-015', fields: { locationName: 'Retired Storage Bay', locationType: 'Storage', parentLocationId: 'location-004', status: recordStatuses.inactive } },
  ],
  tags: [
    { id: 'tag-001', fields: { tagId: seededDemoTagNumber(1), assignedEntity: tagAssignmentKinds.package, assignedId: 'package-001', status: tagStatuses.assigned } },
    { id: 'tag-002', fields: { tagId: seededDemoTagNumber(2), assignedEntity: tagAssignmentKinds.plant, assignedId: 'plant-001', status: tagStatuses.assigned } },
    { id: 'tag-003', fields: { tagId: seededDemoTagNumber(3), assignedEntity: '', assignedId: '', status: tagStatuses.available } },
    ...Array.from({ length: 36 }, (_, index) => {
      const sequence = index + 4;
      const isAssigned = sequence % 4 !== 0;
      const isPackage = sequence % 3 !== 0;

      return {
        id: `tag-${String(sequence).padStart(3, '0')}`,
        fields: {
          tagId: seededDemoTagNumber(sequence),
          assignedEntity: isAssigned ? (isPackage ? tagAssignmentKinds.package : tagAssignmentKinds.plant) : '',
          assignedId: isAssigned
            ? isPackage
              ? `package-${String(sequence + 1).padStart(3, '0')}`
              : `plant-${String(sequence + 1).padStart(3, '0')}`
            : '',
          status: isAssigned ? tagStatuses.assigned : tagStatuses.available,
        },
      };
    }),
  ],
  packages: [
    { id: 'package-001', fields: { packageLabel: 'PKG-2026-0042', itemId: 'item-001', strainId: 'strain-001', quantity: 240, unit: 'Each', locationId: 'location-003', status: recordStatuses.active } },
    { id: 'package-002', fields: { packageLabel: 'PKG-2026-0043', itemId: 'item-002', strainId: 'strain-003', quantity: 180, unit: 'Each', locationId: 'location-004', status: recordStatuses.active } },
    { id: 'package-003', fields: { packageLabel: 'PKG-2026-0044', itemId: 'item-001', strainId: 'strain-002', quantity: 0, unit: 'Each', locationId: 'location-003', status: packageStatuses.finished } },
    { id: 'package-004', fields: { packageLabel: 'PKG-2026-0045', itemId: 'item-001', strainId: 'strain-003', quantity: 96, unit: 'Each', locationId: 'location-002', status: recordStatuses.active } },
    { id: 'package-005', fields: { packageLabel: 'PKG-2026-0046', itemId: 'item-002', strainId: 'strain-001', quantity: 320, unit: 'Each', locationId: 'location-003', status: recordStatuses.active } },
    { id: 'package-006', fields: { packageLabel: 'PKG-2026-0047', itemId: 'item-001', strainId: 'strain-002', quantity: 75, unit: 'Each', locationId: 'location-004', status: packageStatuses.onHold } },
    { id: 'package-007', fields: { packageLabel: 'PKG-2026-0048', itemId: 'item-002', strainId: 'strain-002', quantity: 144, unit: 'Each', locationId: 'location-003', status: recordStatuses.active } },
    { id: 'package-008', fields: { packageLabel: 'PKG-2026-0049', itemId: 'item-001', strainId: 'strain-001', quantity: 210, unit: 'Each', locationId: 'location-002', status: recordStatuses.active } },
    { id: 'package-009', fields: { packageLabel: 'PKG-2026-0050', itemId: 'item-002', strainId: 'strain-003', quantity: 48, unit: 'Each', locationId: 'location-004', status: packageStatuses.onHold } },
    { id: 'package-010', fields: { packageLabel: 'PKG-2026-0051', itemId: 'item-001', strainId: 'strain-003', quantity: 132, unit: 'Each', locationId: 'location-003', status: recordStatuses.active } },
    { id: 'package-011', fields: { packageLabel: 'PKG-2026-0052', itemId: 'item-002', strainId: 'strain-001', quantity: 264, unit: 'Each', locationId: 'location-002', status: recordStatuses.active } },
    { id: 'package-012', fields: { packageLabel: 'PKG-2026-0053', itemId: 'item-001', strainId: 'strain-002', quantity: 36, unit: 'Each', locationId: 'location-004', status: recordStatuses.active } },
    { id: 'package-013', fields: { packageLabel: 'PKG-2026-0054', itemId: 'item-002', strainId: 'strain-002', quantity: 0, unit: 'Each', locationId: 'location-003', status: packageStatuses.finished } },
    { id: 'package-014', fields: { packageLabel: 'PKG-2026-0055', itemId: 'item-001', strainId: 'strain-001', quantity: 188, unit: 'Each', locationId: 'location-002', status: recordStatuses.active } },
    { id: 'package-015', fields: { packageLabel: 'PKG-2026-0056', itemId: 'item-002', strainId: 'strain-003', quantity: 92, unit: 'Each', locationId: 'location-004', status: recordStatuses.active } },
    { id: 'package-016', fields: { packageLabel: 'PKG-2026-0057', itemId: 'item-001', strainId: 'strain-002', quantity: 56, unit: 'Each', locationId: 'location-003', status: packageStatuses.onHold } },
    { id: 'package-017', fields: { packageLabel: 'PKG-2026-0058', itemId: 'item-002', strainId: 'strain-001', quantity: 156, unit: 'Each', locationId: 'location-002', status: recordStatuses.active } },
    { id: 'package-018', fields: { packageLabel: 'PKG-2026-0059', itemId: 'item-001', strainId: 'strain-003', quantity: 204, unit: 'Each', locationId: 'location-004', status: recordStatuses.active } },
    { id: 'package-019', fields: { packageLabel: 'PKG-2026-0060', itemId: 'item-002', strainId: 'strain-002', quantity: 118, unit: 'Each', locationId: 'location-003', status: recordStatuses.active } },
    { id: 'package-020', fields: { packageLabel: 'PKG-2026-0061', itemId: 'item-001', strainId: 'strain-001', quantity: 68, unit: 'Each', locationId: 'location-002', status: recordStatuses.active } },
    { id: 'package-021', fields: { packageLabel: 'PKG-2026-0062', itemId: 'item-002', strainId: 'strain-003', quantity: 240, unit: 'Each', locationId: 'location-004', status: recordStatuses.active } },
    { id: 'package-022', fields: { packageLabel: 'PKG-2026-0063', itemId: 'item-001', strainId: 'strain-002', quantity: 24, unit: 'Each', locationId: 'location-003', status: packageStatuses.onHold } },
    { id: 'package-023', fields: { packageLabel: 'PKG-2026-0064', itemId: 'item-002', strainId: 'strain-001', quantity: 172, unit: 'Each', locationId: 'location-002', status: recordStatuses.active } },
    ...historicalPackages,
  ],
  transports: [
    { id: 'transport-001', fields: { transportNumber: 'TR-2026-001', driverId: 'driver-001', vehicleId: 'vehicle-001', addressId: 'address-001', status: transportStatuses.scheduled } },
    { id: 'transport-002', fields: { transportNumber: 'TR-2026-002', driverId: 'driver-002', vehicleId: 'vehicle-001', addressId: 'address-002', status: transportStatuses.scheduled } },
    { id: 'transport-003', fields: { transportNumber: 'TR-2026-003', driverId: 'driver-001', vehicleId: 'vehicle-002', addressId: 'address-003', status: transportStatuses.scheduled } },
    ...historicalTransports,
  ],
};

const demoTimestamp = '2024-01-01T00:00:00.000Z';

export const mockMasterData = entityKinds.reduce<Readonly<Record<EntityKind, readonly MasterDataRecord[]>>>(
  (data, kind) => ({
    ...data,
    [kind]: mockRecords[kind].map((record) => ({
      ...record,
      fields: { ...record.fields, createdAt: demoTimestamp, updatedAt: demoTimestamp },
    })),
  }),
  mockRecords,
);
