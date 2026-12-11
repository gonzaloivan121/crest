import { getDashboardMetrics } from './dashboard-metrics';
import {
  entityKinds,
  EntityColumnFilter,
  entityDefinitions,
  filterOperators,
  isColumnFilterActive,
  isFilterJoin,
  isFilterOperator,
  TextFilterCondition,
  textFilter,
  getEntityColumnFilterDefinitions,
  getEntityRecordLabel,
  getEntityRecordPreview,
  getWorkspaceColumns,
  fieldDisplayValue,
  displayRecordValue,
  findRecordReferences,
  getEntityReferenceData,
  filterRecords,
  filterRecordsByColumns,
  MasterDataRecord,
  normalizeFormValues,
  paginateRecords,
  splitReferenceIds,
  sortRecords,
  tablePageSizeOptions,
  validatePermissionConfiguration,
  validateRolePermissionAssignments,
  validateTagAssignment,
  validateStrainPercentages,
} from './master-data';
import { mockMasterData } from '../data/mock-master-data';

describe('mockMasterData', () => {
  it('includes enough operational history to exercise large workspaces', () => {
    expect(mockMasterData.employees.length).toBe(8);
    expect(mockMasterData.packages.length).toBeGreaterThanOrEqual(100);
    expect(mockMasterData.transports.length).toBeGreaterThanOrEqual(30);
    expect(mockMasterData.tags.length).toBeGreaterThanOrEqual(30);
    expect(mockMasterData.plants.length).toBeGreaterThanOrEqual(40);
  });

  it('limits the Driver role to transport editing and required read access', () => {
    const driverRole = mockMasterData.roles.find(
      (role) => role.fields['roleName'] === 'Driver',
    );
    expect(driverRole).toBeDefined();

    const permissionIds = new Set(
      typeof driverRole?.fields['permissions'] === 'string'
        ? splitReferenceIds(driverRole.fields['permissions'])
        : [],
    );
    const permissions = mockMasterData.permissions.filter(
      (permission) => permissionIds.has(permission.id),
    );

    expect(new Set(permissions.map((permission) =>
      `${permission.fields['action']} ${permission.fields['entityKind']}`,
    ))).toEqual(new Set([
      'Read drivers',
      'Read transports',
      'Update transports',
      'Read vehicles',
      'Read addresses',
      'Read packages',
    ]));
    expect(permissions).not.toContainEqual(
      expect.objectContaining({
        fields: expect.objectContaining({
          entityKind: 'transports',
          action: 'Delete',
        }),
      }),
    );

    const driverRoleId = driverRole?.id;
    expect(
      mockMasterData.employees
        .filter((employee) => employee.fields['roleId'] === driverRoleId)
        .map((employee) => employee.fields['fullName']),
    ).toEqual([
      'Avery Thompson',
      'Devon Brooks',
    ]);
  });

  it('uses configured options for all populated non-reference select values in the seed', () => {
    for (const kind of entityKinds) {
      for (const field of entityDefinitions[kind].fields) {
        if (field.type !== 'select' || !field.options) {
          continue;
        }
        for (const record of mockMasterData[kind]) {
          const value = record.fields[field.key];
          if (value !== undefined && value !== '') {
            expect(field.options, `${kind}.${field.key} in ${record.id}`).toContain(value);
          }
        }
      }
    }
  });

  it('hides internal IDs from tables and reference previews', () => {
    for (const kind of entityKinds) {
      expect(entityDefinitions[kind].columns.some((column) => column.key === 'id')).toBe(false);
      const record = mockMasterData[kind][0];
      expect(getEntityRecordPreview(kind, record, mockMasterData).fields)
        .not.toContainEqual({ label: 'ID', value: record.id });
    }
  });

  it('adds timestamp columns to every workspace and sorts them chronologically', () => {
    for (const kind of entityKinds) {
      expect(getWorkspaceColumns(entityDefinitions[kind]).slice(-2)).toEqual([
        { key: 'createdAt', label: 'Created at' },
        { key: 'updatedAt', label: 'Updated at' },
      ]);
    }

    const records: MasterDataRecord[] = [
      { id: 'later', fields: { createdAt: '2025-01-02T00:00:00.000Z' } },
      { id: 'earlier', fields: { createdAt: '2024-12-31T00:00:00.000Z' } },
    ];
    const formatted = fieldDisplayValue(records[0], 'createdAt');
    expect(formatted).toBe(new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium', timeStyle: 'medium',
    }).format(new Date('2025-01-02T00:00:00.000Z')));
    expect(sortRecords(records, { key: 'createdAt', direction: 'asc' }).map((record) => record.id))
      .toEqual(['earlier', 'later']);
    expect(filterRecordsByColumns(records, {
      createdAt: textFilter('equals', formatted),
    }).map((record) => record.id)).toEqual(['later']);
    expect(filterRecords(records, formatted).map((record) => record.id)).toEqual(['later']);
  });

  it('includes formatted timestamps in reference previews, including cycle-limited previews', () => {
    for (const kind of entityKinds) {
      const record = mockMasterData[kind][0];
      const timestampFields = [
        { label: 'Created at', value: fieldDisplayValue(record, 'createdAt') },
        { label: 'Updated at', value: fieldDisplayValue(record, 'updatedAt') },
      ];
      expect(getEntityRecordPreview(kind, record, mockMasterData).fields.slice(-2))
        .toEqual(timestampFields);
      expect(getEntityRecordPreview(kind, record, mockMasterData, new Set([`${kind}:${record.id}`])).fields)
        .toEqual(timestampFields);
    }

    const record = { id: 'missing-times', fields: { categoryName: 'Test' } };
    expect(getEntityRecordPreview('categories', record, mockMasterData).fields.slice(-2)).toEqual([
      { label: 'Created at', value: '—' },
      { label: 'Updated at', value: '—' },
    ]);
  });

  it('uses the selected UTC zone in table values, filtering, and nested previews', () => {
    const category = mockMasterData.categories[0];
    const formatted = fieldDisplayValue(category, 'createdAt', 'utc', 'short');
    expect(formatted).toContain('UTC');
    const references = getEntityReferenceData('items', entityDefinitions.items, mockMasterData, undefined, 'utc', 'short');
    expect(references.previews['categoryId']?.[category.id].fields).toContainEqual({
      label: 'Created at', value: formatted,
    });
    expect(filterRecords([category], formatted, 'utc', 'short')).toHaveLength(1);
    expect(filterRecordsByColumns([category], {
      createdAt: textFilter('equals', formatted),
    }, {}, 'utc', 'short')).toHaveLength(1);
  });

  it('provides package and plant records as linked Tag assignment options', () => {
    const references = getEntityReferenceData('tags', entityDefinitions.tags, mockMasterData);

    expect(entityDefinitions.plants.columns.map((column) => column.label)).toContain('Plant');
    expect(references.labels['assignedId']?.['package-0001']).toBe('PKG-2026-0042');
    expect(references.labels['assignedId']?.['plant-0001']).toBe('PLT-2026-0175');
    expect(references.targets['assignedId']?.['package-0001']).toBe('packages');
    expect(references.targets['assignedId']?.['plant-0001']).toBe('plants');
    expect(references.options['assignedId']).toContainEqual(
      expect.objectContaining({ value: 'plant-0017', disabled: true }),
    );
  });

  it('excludes assigned tag targets while preserving the edited tag’s own target', () => {
    const available = getEntityReferenceData('tags', entityDefinitions.tags, mockMasterData);
    expect(available.options['assignedId'].some((option) => option.value === 'package-0001')).toBe(false);
    expect(available.options['assignedId'].some((option) => option.value === 'plant-0001')).toBe(false);
    expect(available.labels['assignedId']['package-0001']).toBe('PKG-2026-0042');

    const editing = getEntityReferenceData('tags', entityDefinitions.tags, mockMasterData, 'tag-0001');
    expect(editing.options['assignedId'].some((option) => option.value === 'package-0001')).toBe(true);
    expect(editing.options['assignedId'].some((option) => option.value === 'plant-0001')).toBe(false);
  });

  it('treats a transport address as a reference', () => {
    const refs = getEntityReferenceData('transports', entityDefinitions.transports, mockMasterData);
    expect(refs.labels['addressId']['address-0001']).toBe('Garden State Cultivation');
    expect(findRecordReferences('addresses', 'address-0001', mockMasterData))
      .toContainEqual(expect.objectContaining({ entityKind: 'transports' }));
  });

  it('keeps every declared record reference pointed at an existing record', () => {
    for (const kind of entityKinds) {
      for (const field of entityDefinitions[kind].fields) {
        const referenceKinds = field.referenceKind
          ? [field.referenceKind]
          : Object.values(field.referenceKindByValue ?? {});
        for (const referenceKind of referenceKinds) {
          const validIds = new Set(mockMasterData[referenceKind].map((record) => record.id));
          for (const record of mockMasterData[kind]) {
            const value = record.fields[field.key];
            const assignedKind = field.referenceKindField
              ? field.referenceKindByValue?.[String(record.fields[field.referenceKindField])]
              : field.referenceKind;
            if (typeof value === 'string' && value && assignedKind === referenceKind) {
              const referenceIds = field.multipleReference
                ? splitReferenceIds(value)
                : [value];
              for (const referenceId of referenceIds) {
                expect(validIds.has(referenceId)).toBe(true);
              }
            }
          }
        }
      }
    }
  });

  it('stores role permissions as links to reusable permission records', () => {
    const role = mockMasterData.roles[0];
    const references = getEntityReferenceData('roles', entityDefinitions.roles, mockMasterData);

    expect(role?.fields['permissions']).toBe(
      mockMasterData.permissions.map((permission) => permission.id).join(','),
    );
    expect(references.labels['permissions']?.['permission-0001']).toBe('Create Employees');
    expect(references.previews['permissions']?.['permission-0001']).toMatchObject({
      label: 'Create Employees',
      fields: [
        { label: 'Workspace', value: 'Employees' },
        { label: 'Action', value: 'Create' },
        { label: 'Status', value: 'Active' },
        { label: 'Created at', value: fieldDisplayValue(mockMasterData.permissions[0], 'createdAt') },
        { label: 'Updated at', value: fieldDisplayValue(mockMasterData.permissions[0], 'updatedAt') },
      ],
    });

    expect(
      findRecordReferences('permissions', 'permission-0001', mockMasterData),
    ).toContainEqual(
      expect.objectContaining({
        entityKind: 'roles',
        recordId: 'role-0001',
        fieldLabel: 'Permissions',
      }),
    );
  });

  it('marks subsequent references as continuations even when a record is missing', () => {
    const role = {
      ...mockMasterData.roles[0],
      fields: { ...mockMasterData.roles[0].fields, permissions: 'permission-0001,missing' },
    };
    const permissions = getEntityRecordPreview('roles', role, mockMasterData).fields
      .filter((field) => field.label === 'Permissions');
    expect(permissions[0]).toMatchObject({ value: 'Create Employees' });
    expect(permissions[0].continuation).toBeUndefined();
    expect(permissions[1]).toMatchObject({ value: 'missing', continuation: true });
  });

  it('seeds each CRUD grant for every entity workspace', () => {
    expect(mockMasterData.permissions).toHaveLength(entityKinds.length * 4);
    for (const kind of entityKinds) {
      for (const action of ['Create', 'Read', 'Update', 'Delete']) {
        expect(mockMasterData.permissions).toContainEqual(
          expect.objectContaining({
            fields: expect.objectContaining({ entityKind: kind, action, status: 'Active' }),
          }),
        );
      }
    }
  });

  it('parses comma-separated multi-reference values', () => {
    expect(splitReferenceIds('permission-0001, permission-0002')).toEqual([
      'permission-0001',
      'permission-0002',
    ]);
  });

  it('requires Read grants for every Create, Update, and Delete role assignment', () => {
    const packageCreate = mockMasterData.permissions.find(
      (permission) =>
        permission.fields['entityKind'] === 'packages' &&
        permission.fields['action'] === 'Create',
    );
    const packageRead = mockMasterData.permissions.find(
      (permission) =>
        permission.fields['entityKind'] === 'packages' &&
        permission.fields['action'] === 'Read',
    );
    if (!packageCreate || !packageRead) {
      throw new Error('Package permission fixtures are missing.');
    }

    expect(
      validateRolePermissionAssignments(
        { permissions: packageCreate.id },
        mockMasterData,
      ),
    ).toContain('Read permission is required for Packages');
    expect(
      validateRolePermissionAssignments(
        { permissions: `${packageRead.id},${packageCreate.id}` },
        mockMasterData,
      ),
    ).toBeNull();
  });

  it('prevents duplicate grants and edits that remove a role required Read grant', () => {
    const packageCreate = mockMasterData.permissions.find(
      (permission) =>
        permission.fields['entityKind'] === 'packages' &&
        permission.fields['action'] === 'Create',
    );
    const transportRead = mockMasterData.permissions.find(
      (permission) =>
        permission.fields['entityKind'] === 'transports' &&
        permission.fields['action'] === 'Read',
    );
    if (!packageCreate || !transportRead) {
      throw new Error('Permission fixtures are missing.');
    }

    expect(
      validatePermissionConfiguration(
        packageCreate.fields,
        mockMasterData,
        packageCreate.id,
      ),
    ).toBeNull();
    expect(
      validatePermissionConfiguration(
        { entityKind: 'packages', action: 'Create', status: 'Active' },
        mockMasterData,
      ),
    ).toBe('A Create permission for Packages already exists.');
    expect(
      validatePermissionConfiguration(
        { ...transportRead.fields, status: 'Inactive' },
        mockMasterData,
        transportRead.id,
      ),
    ).toContain('This change would invalidate role "System Administrator"');
  });

  it('uses the configured reference-label field for each record type', () => {
    expect(getEntityRecordLabel('vehicles', mockMasterData.vehicles[0], mockMasterData))
      .toBe('Ford Transit 250');
    expect(getEntityRecordLabel('permissions', mockMasterData.permissions[0], mockMasterData))
      .toBe('Create Employees');
  });

  it('defines vehicles with required Make and Model and displays every field', () => {
    const definition = entityDefinitions.vehicles;

    expect(definition.columns.map((column) => column.key)).toEqual([
      'make',
      'model',
      'description',
      'plate',
      'vin',
      'status',
    ]);
    expect(definition.fields.find((field) => field.key === 'make')?.required).toBe(true);
    expect(definition.fields.find((field) => field.key === 'model')?.required).toBe(true);
    expect(definition.fields.find((field) => field.key === 'description')?.required).toBeUndefined();
    expect(definition.columns.every((column) =>
      definition.fields.some((field) => field.key === column.key),
    )).toBe(true);
    expect(mockMasterData.vehicles[0]?.fields).toMatchObject({
      make: 'Ford',
      model: 'Transit 250',
      description: 'Cargo van',
    });
  });

  it('uses category records as the required Item category reference', () => {
    const categoryField = entityDefinitions.items.fields.find(
      (field) => field.key === 'categoryId',
    );
    const references = getEntityReferenceData('items', entityDefinitions.items, mockMasterData);

    expect(categoryField).toMatchObject({
      type: 'select',
      referenceKind: 'categories',
      required: true,
    });
    expect(references.options['categoryId']).toContainEqual({
      value: 'category-0001',
      label: 'Usable cannabis',
    });
    expect(references.labels['categoryId']?.['category-0002']).toBe('Packaging');
    expect(findRecordReferences('categories', 'category-0001', mockMasterData)).toContainEqual(
      expect.objectContaining({
        entityKind: 'items',
        recordId: 'item-0001',
        fieldLabel: 'Category',
      }),
    );
  });

  it('builds a full record preview for a linked category reference', () => {
    const references = getEntityReferenceData('items', entityDefinitions.items, mockMasterData);

    expect(references.previews['categoryId']?.['category-0001']).toEqual({
      label: 'Usable cannabis',
      fields: [
        { label: 'Category name', value: 'Usable cannabis' },
        { label: 'Description', value: 'Finished and packaged cannabis products.' },
        { label: 'Status', value: 'Active' },
        { label: 'Created at', value: fieldDisplayValue(mockMasterData.categories[0], 'createdAt') },
        { label: 'Updated at', value: fieldDisplayValue(mockMasterData.categories[0], 'updatedAt') },
      ],
    });
  });
});

describe('filterRecords', () => {
  const records: readonly MasterDataRecord[] = [
    { id: 'one', fields: { name: 'Garden Haze', status: 'Active' } },
    { id: 'two', fields: { name: 'Riverstone Kush', status: 'Inactive' } },
  ];

  it('filters every field case-insensitively and ignores surrounding whitespace', () => {
    expect(filterRecords(records, '  GARDEN ')).toEqual([records[0]]);
  });

  it('returns all records for an empty query without changing the source', () => {
    expect(filterRecords(records, '   ')).toBe(records);
    expect(records).toHaveLength(2);
  });
});

describe('paginateRecords', () => {
  it('supports all requested page sizes', () => {
    expect(tablePageSizeOptions).toEqual([5, 10, 20, 50, 100, 500, 'all']);
  });

  it('paginates search results from the full record list', () => {
    expect(paginateRecords(mockMasterData.packages, 5, 3)).toContainEqual(
      expect.objectContaining({ id: 'package-0019' }),
    );

    const matchingRecords = filterRecords(mockMasterData.packages, 'PKG-2026-0060');

    expect(matchingRecords).toHaveLength(1);
    expect(paginateRecords(matchingRecords, 5, 0)).toEqual([
      expect.objectContaining({ id: 'package-0019' }),
    ]);
  });

  it('returns the requested page and all records for the All option', () => {
    expect(paginateRecords(mockMasterData.packages, 5, 1)).toHaveLength(5);
    expect(paginateRecords(mockMasterData.packages, 'all', 0)).toBe(mockMasterData.packages);
    expect(mockMasterData.packages.length).toBeGreaterThan(20);
  });
});

describe('record table filtering and sorting', () => {
  it('uses configured option labels in categorical filters without changing filter values', () => {
    const filterDefinitions = getEntityColumnFilterDefinitions(
      entityDefinitions.permissions,
      getEntityReferenceData('permissions', entityDefinitions.permissions, mockMasterData),
    );
    const workspaceFilter = filterDefinitions.find((filter) => filter.key === 'entityKind');

    expect(workspaceFilter).toMatchObject({
      type: 'multiSelect',
      options: expect.arrayContaining([
        { value: 'employees', label: 'Employees' },
        { value: 'roles', label: 'Roles' },
      ]),
    });
    expect(
      filterRecordsByColumns(mockMasterData.permissions, {
        entityKind: { type: 'multiSelect', values: ['employees'] },
      }).every((record) => record.fields['entityKind'] === 'employees'),
    ).toBe(true);
  });

  it('builds selectable linked-record filters and numeric range filters', () => {
    const references = getEntityReferenceData(
      'packages',
      entityDefinitions.packages,
      mockMasterData,
    );
    const filterDefinitions = getEntityColumnFilterDefinitions(
      entityDefinitions.packages,
      references,
    );
    const filteredRecords = filterRecordsByColumns(
      mockMasterData.packages,
      { itemId: { type: 'multiSelect', values: ['item-0002'] } },
      references.labels,
    );

    expect(filterDefinitions.find((filter) => filter.key === 'itemId')?.type).toBe('multiSelect');
    expect(filterDefinitions.find((filter) => filter.key === 'quantity')?.type).toBe('numberRange');
    expect(filteredRecords.length).toBeGreaterThan(0);
    expect(filteredRecords.every((record) => record.fields['itemId'] === 'item-0002')).toBe(true);
  });

  it('includes an explicit empty-value option for optional categorical fields', () => {
    const references = getEntityReferenceData('tags', entityDefinitions.tags, mockMasterData);
    const filterDefinitions = getEntityColumnFilterDefinitions(entityDefinitions.tags, references);
    const assignmentFilter = filterDefinitions.find(
      (filter) => filter.key === 'assignedEntity',
    );

    expect(assignmentFilter?.type).toBe('multiSelect');
    if (assignmentFilter?.type === 'multiSelect') {
      expect(assignmentFilter.options).toContainEqual({ value: '', label: 'No value' });
    }

    const unassignedTags = filterRecordsByColumns(mockMasterData.tags, {
      assignedEntity: { type: 'multiSelect', values: [''] },
    });
    expect(unassignedTags.length).toBeGreaterThan(0);
    expect(unassignedTags.every((record) => record.fields['assignedEntity'] === '')).toBe(true);
  });

  it('supports text match operators and inclusive numeric ranges', () => {
    const records: readonly MasterDataRecord[] = [
      { id: 'one', fields: { label: 'Garden Haze', quantity: 10 } },
      { id: 'two', fields: { label: 'Garden Kush', quantity: 20 } },
      { id: 'three', fields: { label: 'River Haze', quantity: 30 } },
    ];

    expect(
      filterRecordsByColumns(records, {
        label: textFilter('startsWith', ' garden '),
        quantity: { type: 'numberRange', min: 10, max: 20 },
      }).map((record) => record.id),
    ).toEqual(['one', 'two']);
    expect(
      filterRecordsByColumns(records, {
        label: textFilter('equals', 'Garden Haze'),
      }).map((record) => record.id),
    ).toEqual(['one']);
  });

  it('combines text conditions with AND and OR from top to bottom, ignoring blank ones', () => {
    const records: readonly MasterDataRecord[] = [
      { id: 'one', fields: { label: 'Garden Haze' } },
      { id: 'two', fields: { label: 'Garden Kush' } },
      { id: 'three', fields: { label: 'River Haze' } },
    ];
    const ids = (conditions: readonly TextFilterCondition[]) =>
      filterRecordsByColumns(records, { label: { type: 'text', conditions } }).map((record) => record.id);

    expect(ids([
      { operator: 'startsWith', value: 'garden', join: 'and' },
      { operator: 'contains', value: 'haze', join: 'and' },
    ])).toEqual(['one']);
    expect(ids([
      { operator: 'startsWith', value: 'garden', join: 'and' },
      { operator: 'endsWith', value: 'haze', join: 'or' },
    ])).toEqual(['one', 'two', 'three']);
    expect(ids([
      { operator: 'contains', value: 'haze', join: 'and' },
      { operator: 'contains', value: '', join: 'or' },
      { operator: 'contains', value: 'river', join: 'and' },
    ])).toEqual(['three']);
  });

  it('exposes filter operators as a single source of truth', () => {
    expect(filterOperators).toEqual({
      contains: 'Contains',
      equals: 'Equals',
      startsWith: 'Starts with',
      endsWith: 'Ends with',
    });
    expect(isFilterOperator('equals')).toBe(true);
    expect(isFilterOperator('toString')).toBe(false);
  });

  it('filters timestamp columns by inclusive date range in the displayed zone', () => {
    const references = getEntityReferenceData('categories', entityDefinitions.categories, mockMasterData);
    const definitions = getEntityColumnFilterDefinitions(
      { ...entityDefinitions.categories, columns: getWorkspaceColumns(entityDefinitions.categories) },
      references,
    );
    expect(definitions.filter((definition) => definition.type === 'dateRange').map((definition) => definition.key))
      .toEqual(['createdAt', 'updatedAt']);

    const records: readonly MasterDataRecord[] = [
      { id: 'a', fields: { createdAt: '2025-01-01T23:30:00.000Z' } },
      { id: 'b', fields: { createdAt: '2025-01-02T00:30:00.000Z' } },
      { id: 'c', fields: { createdAt: '2025-01-04T12:00:00.000Z' } },
    ];
    const ids = (filter: EntityColumnFilter) =>
      filterRecordsByColumns(records, { createdAt: filter }, {}, 'utc').map((record) => record.id);

    expect(ids({ type: 'dateRange', from: '2025-01-02', to: '2025-01-04' })).toEqual(['b', 'c']);
    expect(ids({ type: 'dateRange', from: null, to: '2025-01-01' })).toEqual(['a']);
    expect(ids({ type: 'dateRange', from: '2025-01-03', to: null })).toEqual(['c']);
    expect(ids({ type: 'dateRange', from: '2025-01-05', to: '2025-01-01' })).toEqual([]);
    expect(isColumnFilterActive({ type: 'dateRange', from: null, to: null })).toBe(false);
  });

  it('sorts numeric values numerically and places empty values last', () => {
    const records: readonly MasterDataRecord[] = [
      { id: 'ten', fields: { quantity: 10 } },
      { id: 'two', fields: { quantity: 2 } },
      { id: 'empty', fields: { quantity: '' } },
    ];

    expect(sortRecords(records, { key: 'quantity', direction: 'asc' }).map((record) => record.id))
      .toEqual(['two', 'ten', 'empty']);
  });

  it('sorts reference fields by their displayed labels instead of stored IDs', () => {
    const references = getEntityReferenceData(
      'employees',
      entityDefinitions.employees,
      mockMasterData,
    );
    const employees = mockMasterData.employees.slice(0, 3);

    expect(
      sortRecords(employees, { key: 'roleId', direction: 'asc' }, references.labels)
        .map((record) => record.id),
    ).toEqual(['employee-0003', 'employee-0002', 'employee-0001']);
  });
});

describe('findRecordReferences', () => {
  it('finds every transport that references a vehicle and identifies the field', () => {
    const references = findRecordReferences('vehicles', 'vehicle-0001', mockMasterData);

    expect(references.length).toBeGreaterThan(2);
    expect(references.slice(0, 2).every((reference) =>
      reference.entityKind === 'transports' &&
      reference.fieldLabel === 'Vehicle',
    )).toBe(true);
  });

  it('returns no references when no records point to the target', () => {
    expect(findRecordReferences('items', 'item-0003', mockMasterData)).toEqual([]);
  });

  it('finds Tags assigned to a Package or Plant', () => {
    expect(findRecordReferences('packages', 'package-0001', mockMasterData)).toContainEqual(
      expect.objectContaining({
        entityKind: 'tags',
        recordId: 'tag-0001',
        fieldLabel: 'Package',
      }),
    );
    expect(findRecordReferences('plants', 'plant-0001', mockMasterData)).toContainEqual(
      expect.objectContaining({ entityKind: 'tags', recordId: 'tag-0002' }),
    );
  });

  it('resolves dynamic references using both the record and assignment type', () => {
    const data = {
      ...mockMasterData,
      plants: [
        ...mockMasterData.plants,
        { id: 'package-0001', fields: { plantLabel: 'PLT-COLLISION' } },
      ],
      tags: mockMasterData.tags.map((record) =>
        record.id === 'tag-0002'
          ? {
              ...record,
              fields: { ...record.fields, assignedId: 'package-0001' },
            }
          : record,
      ),
    };

    expect(findRecordReferences('packages', 'package-0001', data).map((reference) => reference.recordId))
      .toContain('tag-0001');
    expect(findRecordReferences('packages', 'package-0001', data).map((reference) => reference.recordId))
      .not.toContain('tag-0002');
  });
});

describe('getDashboardMetrics', () => {
  it('counts active packages at or below the threshold and ignores finished packages', () => {
    const data = {
      ...mockMasterData,
      packages: [
        { id: 'active-low', fields: { quantity: 20, status: 'Active' } },
        { id: 'active-empty', fields: { quantity: 0, status: 'Active' } },
        { id: 'finished-low', fields: { quantity: 5, status: 'Finished' } },
      ],
      tags: [
        { id: 'available', fields: { status: 'Available' } },
        { id: 'assigned', fields: { status: 'Assigned' } },
      ],
    };

    expect(getDashboardMetrics(data)).toEqual([
      { label: 'Active packages', value: 2, detail: 'Across all locations' },
      { label: 'Low quantity', value: 2, detail: 'Active packages at 20 units or less' },
      { label: 'Available tags', value: 1, detail: 'Not currently assigned' },
      { label: 'Employees', value: mockMasterData.employees.length, detail: 'People in this workspace' },
    ]);
  });
});

describe('getEntityReferenceData', () => {
  it('uses Package and Plant choices for tag assignment', () => {
    const assignedToField = entityDefinitions.tags.fields.find(
      (field) => field.key === 'assignedEntity',
    );

    expect(assignedToField?.type).toBe('select');
    expect(assignedToField?.options).toEqual(['Package', 'Plant']);
    expect(assignedToField?.defaultValue).toBe('');
    expect(assignedToField?.placeholder).toBe('- Select -');
  });

  it('uses the requested unit-of-measure choices for items and packages', () => {
    const expectedUnits = [
      'Each',
      'Fluid Ounces',
      'Gallons',
      'Grams',
      'Kilograms',
      'Liters',
      'Milligrams',
      'Milliliters',
      'Ounces',
      'Pints',
      'Pounds',
      'Quarts',
    ];

    for (const kind of ['items', 'packages'] as const) {
      const unitField = entityDefinitions[kind].fields.find((field) => field.key === 'unit');
      expect(unitField?.type).toBe('select');
      expect(unitField?.options).toEqual(expectedUnits);
      expect(unitField?.defaultValue).toBe('');
      for (const record of mockMasterData[kind]) {
        expect(unitField?.options).toContain(record.fields['unit']);
      }
    }
  });

  it('includes employee phone numbers in the employee table columns', () => {
    expect(entityDefinitions.employees.columns).toContainEqual({
      key: 'phone',
      label: 'Phone',
    });
  });

  it('uses employee records for drivers and displays employee names in transport choices', () => {
    const driverReferences = getEntityReferenceData(
      'drivers',
      entityDefinitions.drivers,
      mockMasterData,
      'driver-0001',
    );
    const transportReferences = getEntityReferenceData(
      'transports',
      entityDefinitions.transports,
      mockMasterData,
    );

    expect(driverReferences.options['employeeId']).toContainEqual({
      value: 'employee-0001',
      label: 'Jordan Lee',
    });
    expect(driverReferences.labels['employeeId']?.['employee-0001']).toBe('Jordan Lee');
    expect(driverReferences.kinds['employeeId']).toBe('employees');
    expect(transportReferences.options['driverId']).toContainEqual({
      value: 'driver-0001',
      label: 'Avery Thompson',
    });
    expect(transportReferences.kinds['driverId']).toBe('drivers');
  });

  it('only offers unassigned employees while retaining a driver’s current employee when editing', () => {
    const createReferences = getEntityReferenceData(
      'drivers',
      entityDefinitions.drivers,
      mockMasterData,
    );
    const editReferences = getEntityReferenceData(
      'drivers',
      entityDefinitions.drivers,
      mockMasterData,
      'driver-0001',
    );

    expect(createReferences.options['employeeId']).toContainEqual({
      value: 'employee-0001',
      label: 'Jordan Lee',
    });
    expect(editReferences.options['employeeId']).toContainEqual({
      value: 'employee-0007',
      label: 'Avery Thompson',
    });
  });

  it('disables inactive records in reference options while keeping their display labels', () => {
    const inactiveDriver: MasterDataRecord = {
      ...mockMasterData.drivers[1],
      fields: { ...mockMasterData.drivers[1].fields, status: 'Inactive' },
    };
    const data = {
      ...mockMasterData,
      drivers: mockMasterData.drivers.map((record) =>
        record.id === inactiveDriver.id ? inactiveDriver : record,
      ),
    };
    const references = getEntityReferenceData(
      'transports',
      entityDefinitions.transports,
      data,
    );

    expect(references.options['driverId']).toContainEqual({
      value: 'driver-0002',
      label: 'Devon Brooks',
      disabled: true,
    });
    expect(references.labels['driverId']?.['driver-0002']).toBe('Devon Brooks');
  });

  it('provides package references using existing item, strain, and location records', () => {
    const references = getEntityReferenceData(
      'packages',
      entityDefinitions.packages,
      mockMasterData,
    );

    expect(references.options['itemId']).toContainEqual({
      value: 'item-0001',
      label: 'Flower - 3.5 g',
    });
    expect(references.options['strainId']).toContainEqual({
      value: 'strain-0001',
      label: 'Garden Haze',
    });
    expect(references.labels['locationId']?.['location-0003']).toBe('Secure Storage');
  });

  it('provides employee role labels from role records', () => {
    const references = getEntityReferenceData(
      'employees',
      entityDefinitions.employees,
      mockMasterData,
    );

    expect(references.labels['roleId']?.['role-0001']).toBe('System Administrator');
    expect(references.kinds['roleId']).toBe('roles');
  });

  it('excludes the current location from its parent-location choices', () => {
    const references = getEntityReferenceData(
      'locations',
      entityDefinitions.locations,
      mockMasterData,
      'location-0001',
    );

    expect(references.options['parentLocationId']).not.toContainEqual({
      value: 'location-0001',
      label: 'Cultivation facility',
    });
    expect(references.labels['parentLocationId']?.['location-0001']).toBe('Cultivation facility');
  });
});

describe('normalizeFormValues', () => {
  it('ignores generated labels, trims text fields and converts numeric fields to numbers', () => {
    expect(normalizeFormValues(entityDefinitions.packages, {
      itemId: 'item-0001',
      strainId: 'strain-0001',
      quantity: '18',
      unit: 'Each',
      locationId: 'location-0001',
      status: 'Active',
    })).toEqual({
      itemId: 'item-0001',
      strainId: 'strain-0001',
      quantity: 18,
      unit: 'Each',
      locationId: 'location-0001',
      status: 'Active',
    });
  });

  it('keeps hidden optional percentage fields empty instead of coercing them to zero', () => {
    expect(normalizeFormValues(entityDefinitions.strains, {
      strainName: '  Garden Haze ',
      species: 'Sativa',
      sativaPercentage: '',
      indicaPercentage: '',
      lineage: '',
      status: 'Active',
    })).toMatchObject({
      strainName: 'Garden Haze',
      sativaPercentage: '',
      indicaPercentage: '',
    });
  });

  it('keeps transport driver and vehicle selections as separate record references', () => {
    const referenceData = getEntityReferenceData(
      'transports',
      entityDefinitions.transports,
      mockMasterData,
    );

    expect(referenceData.options['driverId']).toContainEqual({
      value: 'driver-0001',
      label: 'Avery Thompson',
    });
    expect(referenceData.options['vehicleId']).toContainEqual({
      value: 'vehicle-0001',
      label: 'Ford Transit 250 (NJ T82-KLM)',
    });
    expect(referenceData.labels['vehicleId']?.['vehicle-0001']).toBe(
      'Ford Transit 250 (NJ T82-KLM)',
    );
    expect(normalizeFormValues(entityDefinitions.transports, {
      transportNumber: 'TR-NEW',
      type: 'Affiliated',
      driverId: 'driver-0002',
      vehicleId: 'vehicle-0001',
      addressId: 'address-0001',
      estimatedDeparture: '2026-06-01T08:00',
      estimatedArrival: '2026-06-01T12:00',
      packageIds: '',
      status: 'Scheduled',
    })).toMatchObject({
      driverId: 'driver-0002',
      vehicleId: 'vehicle-0001',
      addressId: 'address-0001',
    });
  });
});

describe('validateStrainPercentages', () => {
  it('requires hybrid percentages to be within range and total 100', () => {
    expect(validateStrainPercentages({
      species: 'Hybrid',
      sativaPercentage: 55.5,
      indicaPercentage: 44.5,
    })).toBeNull();
    expect(validateStrainPercentages({
      species: 'Hybrid',
      sativaPercentage: 55,
      indicaPercentage: 40,
    })).toContain('add up to 100%');
    expect(validateStrainPercentages({
      species: 'Hybrid',
      sativaPercentage: -1,
      indicaPercentage: 101,
    })).toContain('between 0 and 100');
    expect(validateStrainPercentages({
      species: 'Hybrid',
      sativaPercentage: 100,
      indicaPercentage: 0,
    })).toContain('select Sativa in the Species dropdown');
    expect(validateStrainPercentages({
      species: 'Hybrid',
      sativaPercentage: 0,
      indicaPercentage: 100,
    })).toContain('select Indica in the Species dropdown');
  });

  it('does not validate percentage values for non-hybrid strains', () => {
    expect(validateStrainPercentages({
      species: 'Sativa',
      sativaPercentage: -20,
      indicaPercentage: 150,
    })).toBeNull();
  });
});

describe('edge-case display and validation helpers', () => {
  it('handles invalid timestamps, IDs, empty values, and mixed reference labels', () => {
    expect(() => fieldDisplayValue(
      { id: 'item-1', fields: { createdAt: 123 } },
      'createdAt',
    )).toThrow('Invalid createdAt timestamp: 123');
    expect(() => fieldDisplayValue(
      { id: 'item-1', fields: { updatedAt: 'not-a-date' } },
      'updatedAt',
    )).toThrow('Invalid updatedAt timestamp: not-a-date');
    expect(fieldDisplayValue({ id: 'item-1', fields: {} }, 'id')).toBe('item-1');
    expect(fieldDisplayValue({ id: 'item-1', fields: { name: '' } }, 'name')).toBe('—');

    expect(displayRecordValue(
      { id: 'role-1', fields: { permissions: 'permission-1,permission-2' } },
      'permissions',
      { permissions: { 'permission-1': 'Read Items' } },
    )).toBe('Read Items, permission-2');
    expect(getEntityRecordLabel(
      'employees',
      { id: 'employee-1', fields: { fullName: 'Ada', roleId: 'missing-role' } },
      mockMasterData,
    )).toBe('Ada');
    expect(getEntityRecordLabel(
      'permissions',
      { id: 'permission-x', fields: { entityKind: 'unknown-entity', action: 'Read' } },
      mockMasterData,
    )).toBe('Read unknown-entity');
    expect(isFilterJoin('and')).toBe(true);
    expect(isFilterJoin('invalid')).toBe(false);
  });

  it('validates tag assignments only when data and both assignment values are present', () => {
    expect(validateTagAssignment({ assignedEntity: 'Package', assignedId: 'package-0001' }))
      .toBeNull();
    expect(validateTagAssignment({}, mockMasterData)).toBeNull();
    expect(validateTagAssignment(
      { assignedEntity: 'Package', assignedId: 'package-0001' },
      mockMasterData,
      'tag-0001',
    )).toBeNull();
    expect(validateTagAssignment(
      { assignedEntity: 'Package', assignedId: 'package-0001' },
      mockMasterData,
    )).toBe('This record is already assigned to another tag.');
  });

  it('handles missing permission lists and unknown entity labels in role validation', () => {
    expect(validateRolePermissionAssignments({ permissions: false }, mockMasterData)).toBeNull();
    const data = {
      ...mockMasterData,
      permissions: [
        { id: 'permission-unknown', fields: { entityKind: 'unknown', action: 'Create', status: 'Active' } },
      ],
      roles: [],
    };
    expect(validateRolePermissionAssignments(
      { permissions: 'permission-unknown' },
      data,
    )).toContain('Read permission is required for unknown');
  });

  it('filters delimited multi-select values and rejects invalid range values', () => {
    const records: MasterDataRecord[] = [
      { id: 'pipe', fields: { refs: 'one|two', quantity: '12', createdAt: 'invalid' } },
      { id: 'comma', fields: { refs: 'one,two', quantity: '', createdAt: 1 } },
      { id: 'empty', fields: { refs: '', quantity: 'not-a-number', createdAt: '2024-01-01T12:00:00.000Z' } },
      { id: 'nan', fields: { refs: 'three', quantity: Number.NaN, createdAt: '2024-01-02T12:00:00.000Z' } },
    ];
    expect(filterRecordsByColumns(records, {
      refs: { type: 'multiSelect', values: ['one|two'] },
    }).map((record) => record.id)).toEqual(['pipe']);
    expect(filterRecordsByColumns(records, {
      refs: { type: 'multiSelect', values: ['two'] },
    }, { refs: { one: 'One', two: 'Two' } }).map((record) => record.id))
      .toEqual(['comma']);
    expect(filterRecordsByColumns(records, {
      quantity: { type: 'numberRange', min: null, max: 12 },
    }).map((record) => record.id)).toEqual(['pipe']);
    expect(filterRecordsByColumns(records, {
      createdAt: { type: 'dateRange', from: '2024-01-01', to: '2024-01-01' },
    }).map((record) => record.id)).toEqual(['empty']);
    expect(filterRecordsByColumns(records, {
      createdAt: { type: 'dateRange', from: '2024-02-01', to: '2024-01-01' },
    })).toEqual([]);
    expect(filterRecordsByColumns(records, {
      refs: { type: 'text', conditions: [] },
    })).toEqual(records);
  });

  it('falls back to the source record when reference values cannot be resolved', () => {
    const record = {
      id: 'transport-1',
      fields: { vehicleId: 'missing-vehicle', transportNumber: 'TR-1' },
    };
    expect(getEntityRecordLabel('transports', record, mockMasterData)).toBe('TR-1');
  });
});
