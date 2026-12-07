import { EntityKind, MasterDataRecord } from '../domain/master-data';

const historicalPackages: readonly MasterDataRecord[] = Array.from(
  { length: 96 },
  (_, index) => {
    const sequence = index + 24;
    const year = 2024 + Math.floor(index / 36);
    const yearlySequence = (index % 36) + 1;
    const itemId = sequence % 4 < 2 ? 'item-001' : 'item-002';
    const status =
      sequence % 17 === 0 ? 'Finished' : sequence % 11 === 0 ? 'On hold' : 'Active';

    return {
      id: `package-${String(sequence).padStart(3, '0')}`,
      fields: {
        packageLabel: `PKG-${year}-${String(1000 + yearlySequence).padStart(4, '0')}`,
        itemId,
        strainId: `strain-${String(((sequence - 1) % 8) + 1).padStart(3, '0')}`,
        quantity: status === 'Finished' ? 0 : (sequence * 37) % 360 + 12,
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
        ? 'Cancelled'
        : sequence % 7 === 0
          ? 'In progress'
          : 'Completed';

    return {
      id: `transport-${String(sequence).padStart(3, '0')}`,
      fields: {
        transportNumber: `TR-${year}-${String(1000 + sequence).padStart(4, '0')}`,
        driverId: `driver-${String(((sequence - 1) % 10) + 1).padStart(3, '0')}`,
        vehicleId: `vehicle-${String(((sequence - 1) % 8) + 1).padStart(3, '0')}`,
        status,
      },
    };
  },
);

export const mockMasterData: Readonly<Record<EntityKind, readonly MasterDataRecord[]>> = {
  employees: [
    { id: 'employee-001', fields: { fullName: 'Jordan Lee', agentNumber: 'AGT1042', roleId: 'role-001', email: 'jordan.lee@example.test', phone: '(609) 555-0142', status: 'Active' } },
    { id: 'employee-002', fields: { fullName: 'Morgan Patel', agentNumber: 'AGT1088', roleId: 'role-002', email: 'morgan.patel@example.test', phone: '(609) 555-0188', status: 'Active' } },
    { id: 'employee-003', fields: { fullName: 'Casey Rivera', agentNumber: 'AGT1091', roleId: 'role-003', email: 'casey.rivera@example.test', phone: '(609) 555-0191', status: 'Active' } },
    { id: 'employee-004', fields: { fullName: 'Riley Chen', agentNumber: 'AGT1114', roleId: 'role-004', email: 'riley.chen@example.test', phone: '(609) 555-0114', status: 'Active' } },
    { id: 'employee-005', fields: { fullName: 'Samira Okafor', agentNumber: 'AGT1127', roleId: 'role-005', email: 'samira.okafor@example.test', phone: '(609) 555-0127', status: 'Active' } },
    { id: 'employee-006', fields: { fullName: 'Noah Bennett', agentNumber: 'AGT1138', roleId: 'role-006', email: 'noah.bennett@example.test', phone: '(609) 555-0138', status: 'Active' } },
    { id: 'employee-007', fields: { fullName: 'Avery Thompson', agentNumber: 'AGT1152', roleId: 'role-001', email: 'avery.thompson@example.test', phone: '(609) 555-0152', status: 'Active' } },
    { id: 'employee-008', fields: { fullName: 'Devon Brooks', agentNumber: 'AGT1166', roleId: 'role-002', email: 'devon.brooks@example.test', phone: '(609) 555-0166', status: 'Active' } },
    { id: 'employee-009', fields: { fullName: 'Emerson Diaz', agentNumber: 'AGT1179', roleId: 'role-003', email: 'emerson.diaz@example.test', phone: '(609) 555-0179', status: 'Active' } },
    { id: 'employee-010', fields: { fullName: 'Finley Morgan', agentNumber: 'AGT1193', roleId: 'role-004', email: 'finley.morgan@example.test', phone: '(609) 555-0193', status: 'Active' } },
    { id: 'employee-011', fields: { fullName: 'Harper Singh', agentNumber: 'AGT1205', roleId: 'role-005', email: 'harper.singh@example.test', phone: '(609) 555-0205', status: 'Active' } },
    { id: 'employee-012', fields: { fullName: 'Quinn Foster', agentNumber: 'AGT1218', roleId: 'role-006', email: 'quinn.foster@example.test', phone: '(609) 555-0218', status: 'Active' } },
    { id: 'employee-013', fields: { fullName: 'Taylor Greene', agentNumber: 'AGT1231', roleId: 'role-001', email: 'taylor.greene@example.test', phone: '(609) 555-0231', status: 'Active' } },
    { id: 'employee-014', fields: { fullName: 'Jamie Park', agentNumber: 'AGT1244', roleId: 'role-002', email: 'jamie.park@example.test', phone: '(609) 555-0244', status: 'Active' } },
    { id: 'employee-015', fields: { fullName: 'Cameron Price', agentNumber: 'AGT1257', roleId: 'role-003', email: 'cameron.price@example.test', phone: '(609) 555-0257', status: 'Active' } },
    { id: 'employee-016', fields: { fullName: 'Alexis Ward', agentNumber: 'AGT1270', roleId: 'role-004', email: 'alexis.ward@example.test', phone: '(609) 555-0270', status: 'Inactive' } },
    { id: 'employee-017', fields: { fullName: 'Rowan Ellis', agentNumber: 'AGT1283', roleId: 'role-005', email: 'rowan.ellis@example.test', phone: '(609) 555-0283', status: 'Active' } },
    { id: 'employee-018', fields: { fullName: 'Skylar James', agentNumber: 'AGT1296', roleId: 'role-006', email: 'skylar.james@example.test', phone: '(609) 555-0296', status: 'Active' } },
  ],
  roles: [
    { id: 'role-001', fields: { roleName: 'Cultivation Manager', description: 'Cultivation operations', permissions: 'permission-001,permission-002,permission-003', status: 'Active' } },
    { id: 'role-002', fields: { roleName: 'Inventory Specialist', description: 'Inventory operations', permissions: 'permission-004,permission-005,permission-006', status: 'Active' } },
    { id: 'role-003', fields: { roleName: 'Compliance Lead', description: 'Compliance oversight', permissions: 'permission-007,permission-008', status: 'Active' } },
    { id: 'role-004', fields: { roleName: 'Quality Assurance Technician', description: 'Product inspections and release checks', permissions: 'permission-004,permission-006,permission-009', status: 'Active' } },
    { id: 'role-005', fields: { roleName: 'Distribution Coordinator', description: 'Outbound orders and transport scheduling', permissions: 'permission-010,permission-011,permission-012,permission-013', status: 'Active' } },
    { id: 'role-006', fields: { roleName: 'Facility Supervisor', description: 'Daily facility operations', permissions: 'permission-014,permission-002,permission-015', status: 'Active' } },
  ],
  permissions: [
    { id: 'permission-001', fields: { permissionName: 'Plants', description: 'Manage plant records and cultivation lifecycle.', status: 'Active' } },
    { id: 'permission-002', fields: { permissionName: 'Locations', description: 'Manage facility locations and rooms.', status: 'Active' } },
    { id: 'permission-003', fields: { permissionName: 'Harvests', description: 'Manage harvest records and activity.', status: 'Active' } },
    { id: 'permission-004', fields: { permissionName: 'Items', description: 'Manage item definitions and categories.', status: 'Active' } },
    { id: 'permission-005', fields: { permissionName: 'Tags', description: 'Manage inventory tags and assignments.', status: 'Active' } },
    { id: 'permission-006', fields: { permissionName: 'Packages', description: 'Manage package records and inventory.', status: 'Active' } },
    { id: 'permission-007', fields: { permissionName: 'Reports', description: 'View and generate operational reports.', status: 'Active' } },
    { id: 'permission-008', fields: { permissionName: 'Audit history', description: 'Review audit history and compliance activity.', status: 'Active' } },
    { id: 'permission-009', fields: { permissionName: 'Quality holds', description: 'Manage product inspections and quality holds.', status: 'Active' } },
    { id: 'permission-010', fields: { permissionName: 'Addresses', description: 'Manage business and facility addresses.', status: 'Active' } },
    { id: 'permission-011', fields: { permissionName: 'Drivers', description: 'Manage authorized transport drivers.', status: 'Active' } },
    { id: 'permission-012', fields: { permissionName: 'Vehicles', description: 'Manage transport vehicles.', status: 'Active' } },
    { id: 'permission-013', fields: { permissionName: 'Transports', description: 'Schedule and manage transports.', status: 'Active' } },
    { id: 'permission-014', fields: { permissionName: 'Employees', description: 'Manage facility employee records.', status: 'Active' } },
    { id: 'permission-015', fields: { permissionName: 'Inventory', description: 'Review and maintain facility inventory.', status: 'Active' } },
  ],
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
    { id: 'driver-001', fields: { employeeId: 'employee-001', driverLicense: 'NJ-D-204815', status: 'Active' } },
    { id: 'driver-002', fields: { employeeId: 'employee-002', driverLicense: 'NJ-D-198402', status: 'Active' } },
    { id: 'driver-003', fields: { employeeId: 'employee-003', driverLicense: 'NJ-D-217604', status: 'Active' } },
    { id: 'driver-004', fields: { employeeId: 'employee-004', driverLicense: 'NJ-D-220317', status: 'Active' } },
    { id: 'driver-005', fields: { employeeId: 'employee-005', driverLicense: 'NJ-D-225981', status: 'Active' } },
    { id: 'driver-006', fields: { employeeId: 'employee-006', driverLicense: 'NJ-D-231406', status: 'Active' } },
    { id: 'driver-007', fields: { employeeId: 'employee-007', driverLicense: 'NJ-D-236552', status: 'Active' } },
    { id: 'driver-008', fields: { employeeId: 'employee-008', driverLicense: 'NJ-D-241673', status: 'Active' } },
    { id: 'driver-009', fields: { employeeId: 'employee-009', driverLicense: 'NJ-D-248809', status: 'Inactive' } },
    { id: 'driver-010', fields: { employeeId: 'employee-010', driverLicense: 'NJ-D-253118', status: 'Active' } },
  ],
  vehicles: [
    { id: 'vehicle-001', fields: { make: 'Ford', model: 'Transit 250', description: 'Cargo van', plate: 'NJ T82-KLM', vin: 'DEMO-VIN-0001', status: 'Active' } },
    { id: 'vehicle-002', fields: { make: 'Mercedes-Benz', model: 'Sprinter', description: 'Cargo van', plate: 'NJ V41-RST', vin: 'DEMO-VIN-0002', status: 'Active' } },
    { id: 'vehicle-003', fields: { make: 'Ram', model: 'ProMaster 2500', description: 'Cargo van', plate: 'NJ R63-HJP', vin: 'DEMO-VIN-0003', status: 'Active' } },
    { id: 'vehicle-004', fields: { make: 'Chevrolet', model: 'Express 3500', description: 'Cargo van', plate: 'NJ C28-WQD', vin: 'DEMO-VIN-0004', status: 'Active' } },
    { id: 'vehicle-005', fields: { make: 'Ford', model: 'Transit Connect', description: 'Cargo van', plate: 'NJ F19-MXA', vin: 'DEMO-VIN-0005', status: 'Active' } },
    { id: 'vehicle-006', fields: { make: 'Isuzu', model: 'NPR-HD', description: 'Box truck', plate: 'NJ I74-BNV', vin: 'DEMO-VIN-0006', status: 'Active' } },
    { id: 'vehicle-007', fields: { make: 'Freightliner', model: 'M2 106', description: 'Box truck', plate: 'NJ G55-ZCT', vin: 'DEMO-VIN-0007', status: 'Active' } },
    { id: 'vehicle-008', fields: { make: 'Nissan', model: 'NV Cargo', description: 'Cargo van', plate: 'NJ N31-KUR', vin: 'DEMO-VIN-0008', status: 'Active' } },
    { id: 'vehicle-009', fields: { make: 'Ford', model: 'Transit 350 HD', description: 'Cargo van', plate: 'NJ F82-JLM', vin: 'DEMO-VIN-0009', status: 'Active' } },
    { id: 'vehicle-010', fields: { make: 'Mercedes-Benz', model: 'Sprinter 3500', description: 'Cargo van', plate: 'NJ M47-PRV', vin: 'DEMO-VIN-0010', status: 'Inactive' } },
  ],
  categories: [
    { id: 'category-001', fields: { categoryName: 'Usable cannabis', description: 'Finished and packaged cannabis products.', status: 'Active' } },
    { id: 'category-002', fields: { categoryName: 'Packaging', description: 'Containers and compliant product packaging.', status: 'Active' } },
    { id: 'category-003', fields: { categoryName: 'Concentrate', description: 'Cannabis concentrates and extracts.', status: 'Active' } },
    { id: 'category-004', fields: { categoryName: 'Edible', description: 'Ingestible cannabis products.', status: 'Active' } },
    { id: 'category-005', fields: { categoryName: 'Tincture', description: 'Oral liquid cannabis products.', status: 'Active' } },
    { id: 'category-006', fields: { categoryName: 'Topical', description: 'Cannabis products intended for topical use.', status: 'Active' } },
    { id: 'category-007', fields: { categoryName: 'Capsule', description: 'Capsule-form cannabis products.', status: 'Active' } },
  ],
  items: [
    { id: 'item-001', fields: { itemName: 'Flower - 3.5 g', categoryId: 'category-001', sku: 'FLW-0035', unit: 'Each', status: 'Active' } },
    { id: 'item-002', fields: { itemName: 'Pre-roll - 1 g', categoryId: 'category-001', sku: 'PRL-0001', unit: 'Each', status: 'Active' } },
    { id: 'item-003', fields: { itemName: 'Child-resistant pouch', categoryId: 'category-002', sku: 'PKG-CRP1', unit: 'Each', status: 'Active' } },
    { id: 'item-004', fields: { itemName: 'Flower - 7 g', categoryId: 'category-001', sku: 'FLW-0070', unit: 'Each', status: 'Active' } },
    { id: 'item-005', fields: { itemName: 'Pre-roll 5-pack - 0.5 g', categoryId: 'category-001', sku: 'PRL-0525', unit: 'Each', status: 'Active' } },
    { id: 'item-006', fields: { itemName: 'Live resin cartridge - 0.5 g', categoryId: 'category-003', sku: 'LRC-0050', unit: 'Each', status: 'Active' } },
    { id: 'item-007', fields: { itemName: 'Gummies - 10 x 10 mg', categoryId: 'category-004', sku: 'EDB-1010', unit: 'Each', status: 'Active' } },
    { id: 'item-008', fields: { itemName: 'Tincture - 30 ml', categoryId: 'category-005', sku: 'TNC-0030', unit: 'Milliliters', status: 'Active' } },
    { id: 'item-009', fields: { itemName: 'Infused pre-roll - 1 g', categoryId: 'category-001', sku: 'IPR-0001', unit: 'Each', status: 'Active' } },
    { id: 'item-010', fields: { itemName: 'Glass jar - 7 g', categoryId: 'category-002', sku: 'PKG-GJ70', unit: 'Each', status: 'Inactive' } },
    { id: 'item-011', fields: { itemName: 'Topical balm - 50 g', categoryId: 'category-006', sku: 'TOP-0050', unit: 'Grams', status: 'Active' } },
    { id: 'item-012', fields: { itemName: 'Capsules - 30 count', categoryId: 'category-007', sku: 'CAP-0030', unit: 'Each', status: 'Active' } },
  ],
  strains: [
    { id: 'strain-001', fields: { strainName: 'Garden Haze', species: 'Sativa', lineage: 'Citrus lineage', status: 'Active' } },
    { id: 'strain-002', fields: { strainName: 'Riverstone Kush', species: 'Indica', lineage: 'Earthy lineage', status: 'Active' } },
    { id: 'strain-003', fields: { strainName: 'Cedar Balance', species: 'Hybrid', sativaPercentage: 50, indicaPercentage: 50, lineage: 'Balanced hybrid', status: 'Active' } },
    { id: 'strain-004', fields: { strainName: 'Blueberry Orchard', species: 'Indica', lineage: 'Berry-forward lineage', status: 'Active' } },
    { id: 'strain-005', fields: { strainName: 'Lemon Meridian', species: 'Sativa', lineage: 'Lemon and pine lineage', status: 'Active' } },
    { id: 'strain-006', fields: { strainName: 'Maple Harbor', species: 'Hybrid', sativaPercentage: 45, indicaPercentage: 55, lineage: 'Balanced dessert lineage', status: 'Active' } },
    { id: 'strain-007', fields: { strainName: 'Copperfield OG', species: 'Indica', lineage: 'Classic OG lineage', status: 'Active' } },
    { id: 'strain-008', fields: { strainName: 'Wildflower Mint', species: 'Hybrid', sativaPercentage: 60, indicaPercentage: 40, lineage: 'Mint and floral lineage', status: 'Active' } },
    { id: 'strain-009', fields: { strainName: 'Sunrise Clementine', species: 'Sativa', lineage: 'Citrus lineage', status: 'Active' } },
    { id: 'strain-010', fields: { strainName: 'Old Mill Remedy', species: 'Hybrid', sativaPercentage: 35, indicaPercentage: 65, lineage: 'Herbal lineage', status: 'Inactive' } },
  ],
  plants: Array.from({ length: 50 }, (_, index) => {
    const sequence = index + 1;
    const growthStages = ['Seedling', 'Vegetative', 'Flowering', 'Harvested'] as const;
    const locationSequence = (index % 13) + 2;

    return {
      id: `plant-${String(sequence).padStart(3, '0')}`,
      fields: {
        plantLabel: `PLT-2026-${String(174 + sequence).padStart(4, '0')}`,
        strainId: `strain-${String((index % 9) + 1).padStart(3, '0')}`,
        locationId: `location-${String(locationSequence).padStart(3, '0')}`,
        growthStage: growthStages[index % growthStages.length],
        status: sequence % 17 === 0 ? 'Inactive' : 'Active',
      },
    };
  }),
  locations: [
    { id: 'location-001', fields: { locationName: 'Cultivation facility', locationType: 'Facility', parentLocationId: '', status: 'Active' } },
    { id: 'location-002', fields: { locationName: 'Flower Room 1', locationType: 'Room', parentLocationId: 'location-001', status: 'Active' } },
    { id: 'location-003', fields: { locationName: 'Secure Storage', locationType: 'Storage', parentLocationId: 'location-001', status: 'Active' } },
    { id: 'location-004', fields: { locationName: 'Distribution center', locationType: 'Facility', parentLocationId: '', status: 'Active' } },
    { id: 'location-005', fields: { locationName: 'Flower Room 2', locationType: 'Room', parentLocationId: 'location-001', status: 'Active' } },
    { id: 'location-006', fields: { locationName: 'Vegetation Room A', locationType: 'Room', parentLocationId: 'location-001', status: 'Active' } },
    { id: 'location-007', fields: { locationName: 'Vegetation Room B', locationType: 'Room', parentLocationId: 'location-001', status: 'Active' } },
    { id: 'location-008', fields: { locationName: 'Drying Room 1', locationType: 'Room', parentLocationId: 'location-001', status: 'Active' } },
    { id: 'location-009', fields: { locationName: 'Curing Vault A', locationType: 'Storage', parentLocationId: 'location-001', status: 'Active' } },
    { id: 'location-010', fields: { locationName: 'Packaging Suite', locationType: 'Room', parentLocationId: 'location-001', status: 'Active' } },
    { id: 'location-011', fields: { locationName: 'Finished Goods Cage', locationType: 'Storage', parentLocationId: 'location-004', status: 'Active' } },
    { id: 'location-012', fields: { locationName: 'Outbound Staging', locationType: 'Room', parentLocationId: 'location-004', status: 'Active' } },
    { id: 'location-013', fields: { locationName: 'Quarantine Room', locationType: 'Room', parentLocationId: 'location-001', status: 'Active' } },
    { id: 'location-014', fields: { locationName: 'Quality Sampling Lab', locationType: 'Room', parentLocationId: 'location-001', status: 'Active' } },
    { id: 'location-015', fields: { locationName: 'Retired Storage Bay', locationType: 'Storage', parentLocationId: 'location-004', status: 'Inactive' } },
  ],
  tags: [
    { id: 'tag-001', fields: { tagId: 'tag-001', assignedEntity: 'Package', assignedId: 'package-001', status: 'Assigned' } },
    { id: 'tag-002', fields: { tagId: 'tag-002', assignedEntity: 'Plant', assignedId: 'plant-001', status: 'Assigned' } },
    { id: 'tag-003', fields: { tagId: 'tag-003', assignedEntity: '', assignedId: '', status: 'Available' } },
    ...Array.from({ length: 36 }, (_, index) => {
      const sequence = index + 4;
      const isAssigned = sequence % 4 !== 0;
      const isPackage = sequence % 3 !== 0;
      const packageNumber = 42 + (sequence % 23);

      return {
        id: `tag-${String(sequence).padStart(3, '0')}`,
        fields: {
          tagId: `tag-${String(sequence).padStart(3, '0')}`,
          assignedEntity: isAssigned ? (isPackage ? 'Package' : 'Plant') : '',
          assignedId: isAssigned
            ? isPackage
              ? `package-${String(packageNumber - 41).padStart(3, '0')}`
              : `plant-${String(sequence + 1).padStart(3, '0')}`
            : '',
          status: isAssigned ? 'Assigned' : 'Available',
        },
      };
    }),
  ],
  packages: [
    { id: 'package-001', fields: { packageLabel: 'PKG-2026-0042', itemId: 'item-001', strainId: 'strain-001', quantity: 240, unit: 'Each', locationId: 'location-003', status: 'Active' } },
    { id: 'package-002', fields: { packageLabel: 'PKG-2026-0043', itemId: 'item-002', strainId: 'strain-003', quantity: 180, unit: 'Each', locationId: 'location-004', status: 'Active' } },
    { id: 'package-003', fields: { packageLabel: 'PKG-2026-0044', itemId: 'item-001', strainId: 'strain-002', quantity: 0, unit: 'Each', locationId: 'location-003', status: 'Finished' } },
    { id: 'package-004', fields: { packageLabel: 'PKG-2026-0045', itemId: 'item-001', strainId: 'strain-003', quantity: 96, unit: 'Each', locationId: 'location-002', status: 'Active' } },
    { id: 'package-005', fields: { packageLabel: 'PKG-2026-0046', itemId: 'item-002', strainId: 'strain-001', quantity: 320, unit: 'Each', locationId: 'location-003', status: 'Active' } },
    { id: 'package-006', fields: { packageLabel: 'PKG-2026-0047', itemId: 'item-001', strainId: 'strain-002', quantity: 75, unit: 'Each', locationId: 'location-004', status: 'On hold' } },
    { id: 'package-007', fields: { packageLabel: 'PKG-2026-0048', itemId: 'item-002', strainId: 'strain-002', quantity: 144, unit: 'Each', locationId: 'location-003', status: 'Active' } },
    { id: 'package-008', fields: { packageLabel: 'PKG-2026-0049', itemId: 'item-001', strainId: 'strain-001', quantity: 210, unit: 'Each', locationId: 'location-002', status: 'Active' } },
    { id: 'package-009', fields: { packageLabel: 'PKG-2026-0050', itemId: 'item-002', strainId: 'strain-003', quantity: 48, unit: 'Each', locationId: 'location-004', status: 'On hold' } },
    { id: 'package-010', fields: { packageLabel: 'PKG-2026-0051', itemId: 'item-001', strainId: 'strain-003', quantity: 132, unit: 'Each', locationId: 'location-003', status: 'Active' } },
    { id: 'package-011', fields: { packageLabel: 'PKG-2026-0052', itemId: 'item-002', strainId: 'strain-001', quantity: 264, unit: 'Each', locationId: 'location-002', status: 'Active' } },
    { id: 'package-012', fields: { packageLabel: 'PKG-2026-0053', itemId: 'item-001', strainId: 'strain-002', quantity: 36, unit: 'Each', locationId: 'location-004', status: 'Active' } },
    { id: 'package-013', fields: { packageLabel: 'PKG-2026-0054', itemId: 'item-002', strainId: 'strain-002', quantity: 0, unit: 'Each', locationId: 'location-003', status: 'Finished' } },
    { id: 'package-014', fields: { packageLabel: 'PKG-2026-0055', itemId: 'item-001', strainId: 'strain-001', quantity: 188, unit: 'Each', locationId: 'location-002', status: 'Active' } },
    { id: 'package-015', fields: { packageLabel: 'PKG-2026-0056', itemId: 'item-002', strainId: 'strain-003', quantity: 92, unit: 'Each', locationId: 'location-004', status: 'Active' } },
    { id: 'package-016', fields: { packageLabel: 'PKG-2026-0057', itemId: 'item-001', strainId: 'strain-002', quantity: 56, unit: 'Each', locationId: 'location-003', status: 'On hold' } },
    { id: 'package-017', fields: { packageLabel: 'PKG-2026-0058', itemId: 'item-002', strainId: 'strain-001', quantity: 156, unit: 'Each', locationId: 'location-002', status: 'Active' } },
    { id: 'package-018', fields: { packageLabel: 'PKG-2026-0059', itemId: 'item-001', strainId: 'strain-003', quantity: 204, unit: 'Each', locationId: 'location-004', status: 'Active' } },
    { id: 'package-019', fields: { packageLabel: 'PKG-2026-0060', itemId: 'item-002', strainId: 'strain-002', quantity: 118, unit: 'Each', locationId: 'location-003', status: 'Active' } },
    { id: 'package-020', fields: { packageLabel: 'PKG-2026-0061', itemId: 'item-001', strainId: 'strain-001', quantity: 68, unit: 'Each', locationId: 'location-002', status: 'Active' } },
    { id: 'package-021', fields: { packageLabel: 'PKG-2026-0062', itemId: 'item-002', strainId: 'strain-003', quantity: 240, unit: 'Each', locationId: 'location-004', status: 'Active' } },
    { id: 'package-022', fields: { packageLabel: 'PKG-2026-0063', itemId: 'item-001', strainId: 'strain-002', quantity: 24, unit: 'Each', locationId: 'location-003', status: 'On hold' } },
    { id: 'package-023', fields: { packageLabel: 'PKG-2026-0064', itemId: 'item-002', strainId: 'strain-001', quantity: 172, unit: 'Each', locationId: 'location-002', status: 'Active' } },
    ...historicalPackages,
  ],
  transports: [
    { id: 'transport-001', fields: { transportNumber: 'TR-2026-001', driverId: 'driver-001', vehicleId: 'vehicle-001', status: 'Scheduled' } },
    { id: 'transport-002', fields: { transportNumber: 'TR-2026-002', driverId: 'driver-002', vehicleId: 'vehicle-001', status: 'Scheduled' } },
    { id: 'transport-003', fields: { transportNumber: 'TR-2026-003', driverId: 'driver-001', vehicleId: 'vehicle-002', status: 'Scheduled' } },
    ...historicalTransports,
  ],
};
