import { fromDateTimeInput } from './date-time-input';

export const entityKinds = [
  'employees',
  'roles',
  'permissions',
  'addresses',
  'drivers',
  'vehicles',
  'categories',
  'items',
  'strains',
  'plants',
  'locations',
  'tags',
  'packages',
  'transports',
  'harvests',
] as const;

export type EntityKind = (typeof entityKinds)[number];
export type EntityValue = string | number | boolean;
export const crudActions = ['Create', 'Read', 'Update', 'Delete'] as const;
export type CrudAction = (typeof crudActions)[number];
export const tablePageSizeOptions = [5, 10, 20, 50, 100, 500, 'all'] as const;
export type TablePageSize = (typeof tablePageSizeOptions)[number];

export interface MasterDataRecord {
  readonly id: string;
  readonly fields: Readonly<Record<string, EntityValue>>;
}

export type MasterDataSeed = Readonly<Record<EntityKind, readonly MasterDataRecord[]>> & {};

export interface EntityField {
  readonly key: string;
  readonly label: string;
  readonly type: 'text' | 'email' | 'tel' | 'number' | 'select' | 'multiSelect' | 'datetime';
  readonly autoLabelPrefix?: string;
  readonly readOnly?: boolean;
  readonly required?: boolean;
  readonly pattern?: string;
  readonly patternError?: string;
  readonly options?: readonly string[];
  readonly optionLabels?: Readonly<Record<string, string>>;
  readonly max?: number;
  readonly step?: number | 'any';
  readonly defaultValue?: string;
  readonly placeholder?: string;
  readonly visibleWhen?: { readonly fieldKey: string; readonly value: string };
  readonly referenceKind?: EntityKind;
  readonly multipleReference?: boolean;
  readonly referenceOptionDisplay?: 'labelWithLicensePlate';
  readonly referenceKindField?: string;
  readonly referenceKindByValue?: Readonly<Record<string, EntityKind>>;
  readonly uniqueReference?: boolean;
}

export interface EntityReferenceOption {
  readonly value: string;
  readonly label: string;
  readonly disabled?: boolean;
}

export interface EntityReferenceData {
  readonly options: Readonly<Record<string, readonly EntityReferenceOption[]>>;
  readonly labels: Readonly<Record<string, Readonly<Record<string, string>>>>;
  readonly kinds: Readonly<Record<string, EntityKind>>;
  readonly targets: Readonly<Record<string, Readonly<Record<string, EntityKind>>>>;
  readonly previews: Readonly<Record<string, Readonly<Record<string, EntityReferencePreview>>>>;
}

export interface EntityReferencePreview {
  readonly label: string;
  readonly fields: readonly EntityReferencePreviewField[];
}

export interface EntityReferencePreviewField {
  readonly label: string;
  readonly value: string;
  readonly continuation?: boolean;
  readonly reference?: {
    readonly kind: EntityKind;
    readonly recordId: string;
    readonly preview: EntityReferencePreview;
  };
}

interface RecordReference {
  readonly entityKind: EntityKind;
  readonly entityLabel: string;
  readonly recordId: string;
  readonly recordLabel: string;
  readonly fieldLabel: string;
}

export interface RecordReferenceDetails extends RecordReference {
  readonly preview: EntityReferencePreview;
}

export interface EntityColumn {
  readonly key: string;
  readonly label: string;
}

const timestampColumns: readonly EntityColumn[] = [
  { key: 'createdAt', label: 'Created at' },
  { key: 'updatedAt', label: 'Updated at' },
];

export function getWorkspaceColumns(definition: EntityDefinition): readonly EntityColumn[] {
  return [...definition.columns, ...timestampColumns];
}

const timestampKeys: ReadonlySet<string> = new Set([
  'createdAt',
  'updatedAt',
  'estimatedDeparture',
  'estimatedArrival',
  'finishDate',
]);

export function isTimestampField(key: string): boolean {
  return timestampKeys.has(key);
}

export type DateZone = 'local' | 'utc';
export type DateFormat = 'medium' | 'short';
const timestampFormatters: Record<DateZone, Record<DateFormat, Intl.DateTimeFormat>> = {
  local: {
    medium: new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'medium' }),
    short: new Intl.DateTimeFormat(undefined, { dateStyle: 'short', timeStyle: 'short' }),
  },
  utc: {
    medium: new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'medium',
      timeZone: 'UTC',
    }),
    short: new Intl.DateTimeFormat(undefined, {
      dateStyle: 'short',
      timeStyle: 'short',
      timeZone: 'UTC',
    }),
  },
};

function formatFieldValue(
  key: string,
  value: EntityValue,
  dateZone: DateZone = 'local',
  dateFormat: DateFormat = 'medium',
): string {
  if (!isTimestampField(key)) {
    return String(value);
  }
  if (typeof value !== 'string') {
    throw new Error(`Invalid ${key} timestamp: ${value}`);
  }
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) {
    throw new Error(`Invalid ${key} timestamp: ${value}`);
  }
  return (
    timestampFormatters[dateZone][dateFormat].format(date) + (dateZone === 'utc' ? ' UTC' : '')
  );
}

type FilterOperator = keyof typeof filterOperators;

export const filterJoins = { and: 'AND', or: 'OR' } as const;
export type FilterJoin = keyof typeof filterJoins;

export function isFilterOperator(value: string): value is FilterOperator {
  return Object.hasOwn(filterOperators, value);
}

export function isFilterJoin(value: string): value is FilterJoin {
  return Object.hasOwn(filterJoins, value);
}

export interface TextFilterCondition {
  readonly operator: FilterOperator;
  readonly value: string;
  /** How this condition combines with the previous one; ignored for the first condition. */
  readonly join: FilterJoin;
}

export type EntityColumnFilter =
  | { readonly type: 'text'; readonly conditions: readonly TextFilterCondition[] }
  | { readonly type: 'multiSelect'; readonly values: readonly string[] }
  | { readonly type: 'numberRange'; readonly min: number | null; readonly max: number | null }
  | {
      readonly type: 'dateRange';
      /** Inclusive calendar dates (YYYY-MM-DD) in the displayed time zone. */
      readonly from: string | null;
      readonly to: string | null;
    };

/** Date-valued fields that get a date range filter. Add future date fields here. */
const dateFilterFieldKeys: readonly string[] = [
  ...timestampColumns.map((column) => column.key),
  'finishDate',
];

function isDateFilterField(key: string): boolean {
  return dateFilterFieldKeys.includes(key);
}

function calendarDate(value: string, zone: DateZone): string | null {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) {
    return null;
  }
  if (zone === 'utc') {
    return date.toISOString().slice(0, 10);
  }
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function matchesTextCondition(value: string, condition: TextFilterCondition): boolean {
  const query = condition.value.trim().toLocaleLowerCase();
  switch (condition.operator) {
    case 'equals':
      return value === query;
    case 'startsWith':
      return value.startsWith(query);
    case 'endsWith':
      return value.endsWith(query);
    case 'contains':
      return value.includes(query);
  }
}

export function isDateRangeInvalid(filter: {
  readonly from: string | null;
  readonly to: string | null;
}): boolean {
  return filter.from !== null && filter.to !== null && filter.from > filter.to;
}

export type EntityColumnFilters = Readonly<Record<string, EntityColumnFilter>>;

export type EntityColumnFilterDefinition =
  | { readonly key: string; readonly label: string; readonly type: 'text' }
  | {
      readonly key: string;
      readonly label: string;
      readonly type: 'multiSelect';
      readonly options: readonly EntityReferenceOption[];
    }
  | { readonly key: string; readonly label: string; readonly type: 'numberRange' }
  | { readonly key: string; readonly label: string; readonly type: 'dateRange' };

export interface EntitySortState {
  readonly key: string;
  readonly direction: 'asc' | 'desc';
}

export interface EntityDefinition {
  readonly label: string;
  readonly singularLabel: string;
  readonly description: string;
  readonly referenceLabelField: string | readonly string[];
  readonly columns: readonly EntityColumn[];
  readonly fields: readonly EntityField[];
  readonly validate?: (
    fields: Readonly<Record<string, EntityValue>>,
    data?: MasterDataSeed,
    currentRecordId?: string,
  ) => string | null;
}

export const entityLabels: Readonly<Record<EntityKind, string>> = {
  employees: 'Employees',
  roles: 'Roles',
  permissions: 'Permissions',
  addresses: 'Addresses',
  drivers: 'Drivers',
  vehicles: 'Vehicles',
  categories: 'Categories',
  items: 'Items',
  strains: 'Strains',
  plants: 'Plants',
  locations: 'Locations',
  tags: 'Tags',
  packages: 'Packages',
  transports: 'Transports',
  harvests: 'Harvests',
};

export const recordStatuses = { active: 'Active', inactive: 'Inactive' } as const;
export type RecordStatus = (typeof recordStatuses)[keyof typeof recordStatuses];
const activeOptions = Object.values(recordStatuses);

export function supportsRecordStatus(definition: EntityDefinition): boolean {
  return definition.fields.some(
    (field) =>
      field.key === 'status' &&
      field.type === 'select' &&
      !field.readOnly &&
      field.options?.length === activeOptions.length &&
      activeOptions.every((status) => field.options?.includes(status)),
  );
}
export const growthStageOptions = ['Seedling', 'Vegetative', 'Flowering', 'Harvested'] as const;
export const strainSpecies = { sativa: 'Sativa', indica: 'Indica', hybrid: 'Hybrid' } as const;
const strainOptions = Object.values(strainSpecies);
export const tagAssignmentKinds = { package: 'Package', plant: 'Plant' } as const;
const tagAssignmentOptions = Object.values(tagAssignmentKinds);
export const tagStatuses = {
  available: 'Available',
  assigned: 'Assigned',
  retired: 'Retired',
} as const;
const tagStatusOptions = Object.values(tagStatuses);
export const packageStatuses = {
  active: recordStatuses.active,
  onHold: 'On hold',
  finished: 'Finished',
  transporting: 'Transporting',
  transported: 'Transported',
} as const;
const packageStatusOptions = Object.values(packageStatuses);
export const transportStatuses = {
  scheduled: 'Scheduled',
  inProgress: 'In progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
} as const;
const transportStatusOptions = Object.values(transportStatuses);
export const transportTypes = {
  affiliated: 'Affiliated',
  compliance: 'Compliance',
  lab: 'Lab',
  wholesale: 'Wholesale',
} as const;
const transportTypeOptions = Object.values(transportTypes);
const unitOfMeasures = {
  each: 'Each',
  fluidOunces: 'Fluid Ounces',
  gallons: 'Gallons',
  grams: 'Grams',
  kilograms: 'Kilograms',
  liters: 'Liters',
  milligrams: 'Milligrams',
  milliliters: 'Milliliters',
  ounces: 'Ounces',
  pints: 'Pints',
  pounds: 'Pounds',
  quarts: 'Quarts',
} as const;
export const unitOfMeasureOptions = Object.values(unitOfMeasures);
export const filterOperators = {
  contains: 'Contains',
  equals: 'Equals',
  startsWith: 'Starts with',
  endsWith: 'Ends with',
} as const;
const filterOperatorOptions = Object.values(filterOperators);

export const entityDefinitions: Readonly<Record<EntityKind, EntityDefinition>> = {
  employees: {
    label: 'Employees',
    singularLabel: 'Employee',
    description: 'Manage facility personnel and their assigned roles.',
    referenceLabelField: 'fullName',
    columns: [
      { key: 'fullName', label: 'Employee' },
      { key: 'agentNumber', label: 'Agent number' },
      { key: 'roleId', label: 'Role' },
      { key: 'email', label: 'Email' },
      { key: 'phone', label: 'Phone' },
      { key: 'status', label: 'Status' },
    ],
    fields: [
      {
        key: 'fullName',
        label: 'Full name',
        type: 'text',
        required: true,
        placeholder: 'Enter full name',
      },
      {
        key: 'agentNumber',
        label: 'Agent number',
        type: 'text',
        required: true,
        placeholder: 'Enter agent number',
      },
      { key: 'roleId', label: 'Role', type: 'select', referenceKind: 'roles', required: true },
      { key: 'email', label: 'Email', type: 'email', placeholder: 'Enter email' },
      { key: 'phone', label: 'Phone', type: 'tel', placeholder: 'Enter phone number' },
      { key: 'status', label: 'Status', type: 'select', options: activeOptions, required: true },
    ],
  },
  roles: {
    label: 'Roles',
    singularLabel: 'Role',
    description: 'Define internal role names and permission summaries.',
    referenceLabelField: 'roleName',
    columns: [
      { key: 'roleName', label: 'Role' },
      { key: 'description', label: 'Description' },
      { key: 'permissions', label: 'Permissions' },
      { key: 'status', label: 'Status' },
    ],
    fields: [
      {
        key: 'roleName',
        label: 'Role name',
        type: 'text',
        required: true,
        placeholder: 'Enter role name',
      },
      { key: 'description', label: 'Description', type: 'text', placeholder: 'Enter description' },
      {
        key: 'permissions',
        label: 'Permissions',
        type: 'multiSelect',
        referenceKind: 'permissions',
        multipleReference: true,
        required: true,
      },
      { key: 'status', label: 'Status', type: 'select', options: activeOptions, required: true },
    ],
    validate: validateRolePermissionAssignments,
  },
  permissions: {
    label: 'Permissions',
    singularLabel: 'Permission',
    description: 'Configure Create, Read, Update, and Delete access for each workspace.',
    referenceLabelField: ['action', 'entityKind'],
    columns: [
      { key: 'entityKind', label: 'Workspace' },
      { key: 'action', label: 'Action' },
      { key: 'status', label: 'Status' },
    ],
    fields: [
      {
        key: 'entityKind',
        label: 'Workspace',
        type: 'select',
        options: [...entityKinds],
        optionLabels: entityLabels,
        defaultValue: '',
        required: true,
      },
      {
        key: 'action',
        label: 'Action',
        type: 'select',
        options: [...crudActions],
        defaultValue: '',
        required: true,
      },
      { key: 'status', label: 'Status', type: 'select', options: activeOptions, required: true },
    ],
    validate: validatePermissionConfiguration,
  },
  addresses: {
    label: 'Addresses',
    singularLabel: 'Address',
    description: 'Maintain facility and business addresses used across operations.',
    referenceLabelField: 'label',
    columns: [
      { key: 'label', label: 'Address name' },
      { key: 'address1', label: 'Street address' },
      { key: 'address2', label: 'Suite / unit' },
      { key: 'city', label: 'City' },
      { key: 'state', label: 'State' },
      { key: 'zipCode', label: 'ZIP code' },
    ],
    fields: [
      {
        key: 'label',
        label: 'Address name',
        type: 'text',
        required: true,
        placeholder: 'Enter address name',
      },
      {
        key: 'address1',
        label: 'Street address',
        type: 'text',
        required: true,
        placeholder: 'Enter street address',
      },
      { key: 'address2', label: 'Suite / unit', type: 'text', placeholder: 'Enter suite / unit' },
      { key: 'city', label: 'City', type: 'text', required: true, placeholder: 'Enter city' },
      { key: 'state', label: 'State', type: 'text', required: true, placeholder: 'Enter state' },
      {
        key: 'zipCode',
        label: 'ZIP code',
        type: 'text',
        required: true,
        placeholder: 'Enter ZIP code',
      },
    ],
  },
  drivers: {
    label: 'Drivers',
    singularLabel: 'Driver',
    description: 'Manage employee drivers independently from their assigned vehicles.',
    referenceLabelField: 'employeeId',
    columns: [
      { key: 'employeeId', label: 'Employee' },
      { key: 'driverLicense', label: 'Driver license' },
      { key: 'status', label: 'Status' },
    ],
    fields: [
      {
        key: 'employeeId',
        label: 'Employee',
        type: 'select',
        referenceKind: 'employees',
        required: true,
        uniqueReference: true,
      },
      {
        key: 'driverLicense',
        label: 'Driver license number',
        type: 'text',
        required: true,
        placeholder: 'Enter driver license number',
      },
      { key: 'status', label: 'Status', type: 'select', options: activeOptions, required: true },
    ],
  },
  vehicles: {
    label: 'Vehicles',
    singularLabel: 'Vehicle',
    description: 'Manage vehicles independently from their assigned drivers.',
    referenceLabelField: ['make', 'model'],
    columns: [
      { key: 'make', label: 'Make' },
      { key: 'model', label: 'Model' },
      { key: 'description', label: 'Description' },
      { key: 'plate', label: 'License plate' },
      { key: 'vin', label: 'VIN' },
      { key: 'status', label: 'Status' },
    ],
    fields: [
      { key: 'make', label: 'Make', type: 'text', required: true, placeholder: 'Enter make' },
      { key: 'model', label: 'Model', type: 'text', required: true, placeholder: 'Enter model' },
      { key: 'description', label: 'Description', type: 'text', placeholder: 'Enter description' },
      {
        key: 'plate',
        label: 'License plate',
        type: 'text',
        required: true,
        placeholder: 'Enter license plate',
      },
      { key: 'vin', label: 'VIN', type: 'text', placeholder: 'Enter VIN' },
      { key: 'status', label: 'Status', type: 'select', options: activeOptions, required: true },
    ],
  },
  categories: {
    label: 'Categories',
    singularLabel: 'Category',
    description: 'Manage the categories used to organize item records.',
    referenceLabelField: 'categoryName',
    columns: [
      { key: 'categoryName', label: 'Category' },
      { key: 'description', label: 'Description' },
      { key: 'status', label: 'Status' },
    ],
    fields: [
      {
        key: 'categoryName',
        label: 'Category name',
        type: 'text',
        required: true,
        placeholder: 'Enter category name',
      },
      { key: 'description', label: 'Description', type: 'text', placeholder: 'Enter description' },
      { key: 'status', label: 'Status', type: 'select', options: activeOptions, required: true },
    ],
  },
  items: {
    label: 'Items',
    singularLabel: 'Item',
    description: 'Manage sellable and operational item definitions.',
    referenceLabelField: 'itemName',
    columns: [
      { key: 'itemName', label: 'Item' },
      { key: 'categoryId', label: 'Category' },
      { key: 'sku', label: 'SKU' },
      { key: 'price', label: 'Price' },
      { key: 'unit', label: 'Unit of measure' },
      { key: 'status', label: 'Status' },
    ],
    fields: [
      {
        key: 'itemName',
        label: 'Item name',
        type: 'text',
        required: true,
        placeholder: 'Enter item name',
      },
      {
        key: 'categoryId',
        label: 'Category',
        type: 'select',
        referenceKind: 'categories',
        required: true,
      },
      { key: 'sku', label: 'SKU', type: 'text', required: true, placeholder: 'Enter SKU' },
      {
        key: 'price',
        label: 'Price',
        type: 'number',
        step: 'any',
        required: true,
        placeholder: 'Enter price',
      },
      {
        key: 'unit',
        label: 'Unit of measure',
        type: 'select',
        options: unitOfMeasureOptions,
        defaultValue: '',
        required: true,
      },
      { key: 'status', label: 'Status', type: 'select', options: activeOptions, required: true },
    ],
  },
  strains: {
    label: 'Strains',
    singularLabel: 'Strain',
    description: 'Catalog strain names and descriptive lineage information.',
    referenceLabelField: 'strainName',
    columns: [
      { key: 'strainName', label: 'Strain' },
      { key: 'species', label: 'Species' },
      { key: 'sativaPercentage', label: 'Sativa %' },
      { key: 'indicaPercentage', label: 'Indica %' },
      { key: 'lineage', label: 'Lineage' },
      { key: 'status', label: 'Status' },
    ],
    fields: [
      {
        key: 'strainName',
        label: 'Strain name',
        type: 'text',
        required: true,
        placeholder: 'Enter strain name',
      },
      {
        key: 'species',
        label: 'Species',
        type: 'select',
        options: strainOptions,
        required: true,
      },
      {
        key: 'sativaPercentage',
        label: 'Sativa %',
        type: 'number',
        max: 100,
        placeholder: 'Enter percentage',
        step: 'any',
        visibleWhen: { fieldKey: 'species', value: strainSpecies.hybrid },
      },
      {
        key: 'indicaPercentage',
        label: 'Indica %',
        type: 'number',
        max: 100,
        placeholder: 'Enter percentage',
        step: 'any',
        visibleWhen: { fieldKey: 'species', value: strainSpecies.hybrid },
      },
      { key: 'lineage', label: 'Lineage', type: 'text', placeholder: 'Enter lineage' },
      { key: 'status', label: 'Status', type: 'select', options: activeOptions, required: true },
    ],
    validate: validateStrainPercentages,
  },
  plants: {
    label: 'Plants',
    singularLabel: 'Plant',
    description: 'Track individual plants through cultivation and harvest stages.',
    referenceLabelField: 'plantLabel',
    columns: [
      { key: 'plantLabel', label: 'Plant' },
      { key: 'strainId', label: 'Strain' },
      { key: 'locationId', label: 'Location' },
      { key: 'growthStage', label: 'Growth stage' },
      { key: 'status', label: 'Status' },
    ],
    fields: [
      {
        key: 'plantLabel',
        label: 'Plant',
        type: 'text',
        autoLabelPrefix: 'PLT',
        placeholder: 'Enter plant label',
      },
      {
        key: 'strainId',
        label: 'Strain',
        type: 'select',
        referenceKind: 'strains',
        required: true,
      },
      {
        key: 'locationId',
        label: 'Location',
        type: 'select',
        referenceKind: 'locations',
        required: true,
      },
      {
        key: 'growthStage',
        label: 'Growth stage',
        type: 'select',
        options: growthStageOptions,
        required: true,
      },
      { key: 'status', label: 'Status', type: 'select', options: activeOptions, required: true },
    ],
  },
  locations: {
    label: 'Locations',
    singularLabel: 'Location',
    description: 'Organize facility areas, rooms, and storage locations.',
    referenceLabelField: 'locationName',
    columns: [
      { key: 'locationName', label: 'Location' },
      { key: 'locationType', label: 'Type' },
      { key: 'parentLocationId', label: 'Parent location' },
      { key: 'status', label: 'Status' },
    ],
    fields: [
      {
        key: 'locationName',
        label: 'Location name',
        type: 'text',
        required: true,
        placeholder: 'Enter location name',
      },
      {
        key: 'locationType',
        label: 'Location type',
        type: 'text',
        required: true,
        placeholder: 'Enter location type',
      },
      {
        key: 'parentLocationId',
        label: 'Parent location',
        type: 'select',
        referenceKind: 'locations',
      },
      { key: 'status', label: 'Status', type: 'select', options: activeOptions, required: true },
    ],
  },
  tags: {
    label: 'Tags',
    singularLabel: 'Tag',
    description: 'Track tag identifiers and their current assignment.',
    referenceLabelField: 'tagId',
    columns: [
      { key: 'tagId', label: 'Tag' },
      { key: 'assignedEntity', label: 'Assigned to' },
      { key: 'assignedId', label: 'Record' },
      { key: 'status', label: 'Status' },
    ],
    fields: [
      { key: 'tagId', label: 'Tag', type: 'text', autoLabelPrefix: 'TAG' },
      {
        key: 'assignedEntity',
        label: 'Assigned to',
        type: 'select',
        options: tagAssignmentOptions,
        defaultValue: '',
      },
      {
        key: 'assignedId',
        label: 'Record',
        type: 'select',
        referenceKindField: 'assignedEntity',
        uniqueReference: true,
        referenceKindByValue: {
          [tagAssignmentKinds.package]: 'packages',
          [tagAssignmentKinds.plant]: 'plants',
        },
        defaultValue: '',
      },
      { key: 'status', label: 'Status', type: 'select', options: tagStatusOptions, required: true },
    ],
    validate: validateTagAssignment,
  },
  packages: {
    label: 'Packages',
    singularLabel: 'Package',
    description: 'View packages, item quantities, and current locations.',
    referenceLabelField: 'packageLabel',
    columns: [
      { key: 'packageLabel', label: 'Package' },
      { key: 'itemId', label: 'Item' },
      { key: 'strainId', label: 'Strain' },
      { key: 'quantity', label: 'Quantity' },
      { key: 'unit', label: 'Unit of measure' },
      { key: 'locationId', label: 'Location' },
      { key: 'status', label: 'Status' },
      { key: 'finishDate', label: 'Finish date' },
    ],
    fields: [
      { key: 'packageLabel', label: 'Package', type: 'text', autoLabelPrefix: 'PKG' },
      { key: 'itemId', label: 'Item', type: 'select', referenceKind: 'items', required: true },
      { key: 'strainId', label: 'Strain', type: 'select', referenceKind: 'strains' },
      {
        key: 'quantity',
        label: 'Quantity',
        type: 'number',
        required: true,
        placeholder: 'Enter quantity',
      },
      {
        key: 'unit',
        label: 'Unit of measure',
        type: 'select',
        options: unitOfMeasureOptions,
        defaultValue: '',
        required: true,
      },
      {
        key: 'locationId',
        label: 'Location',
        type: 'select',
        referenceKind: 'locations',
        required: true,
      },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: packageStatusOptions,
        required: true,
      },
      { key: 'finishDate', label: 'Finish date', type: 'datetime', readOnly: true },
    ],
    validate: validatePackage,
  },
  transports: {
    label: 'Transports',
    singularLabel: 'Transport',
    description: 'Create a transport by selecting its driver and vehicle independently.',
    referenceLabelField: 'transportNumber',
    columns: [
      { key: 'transportNumber', label: 'Transport' },
      { key: 'type', label: 'Type' },
      { key: 'price', label: 'Price' },
      { key: 'driverId', label: 'Driver' },
      { key: 'vehicleId', label: 'Vehicle' },
      { key: 'addressId', label: 'Address' },
      { key: 'estimatedDeparture', label: 'Estimated departure' },
      { key: 'estimatedArrival', label: 'Estimated arrival' },
      { key: 'packageIds', label: 'Packages' },
      { key: 'status', label: 'Status' },
    ],
    fields: [
      { key: 'transportNumber', label: 'Transport number', type: 'text', autoLabelPrefix: 'TRA' },
      {
        key: 'type',
        label: 'Type',
        type: 'select',
        options: transportTypeOptions,
        defaultValue: transportTypes.affiliated,
        required: true,
      },
      {
        key: 'driverId',
        label: 'Driver',
        type: 'select',
        referenceKind: 'drivers',
        required: true,
      },
      {
        key: 'vehicleId',
        label: 'Vehicle',
        type: 'select',
        referenceKind: 'vehicles',
        referenceOptionDisplay: 'labelWithLicensePlate',
        required: true,
      },
      {
        key: 'addressId',
        label: 'Address',
        type: 'select',
        referenceKind: 'addresses',
        required: true,
      },
      { key: 'estimatedDeparture', label: 'Estimated departure', type: 'datetime', required: true },
      { key: 'estimatedArrival', label: 'Estimated arrival', type: 'datetime', required: true },
      {
        key: 'packageIds',
        label: 'Packages',
        type: 'multiSelect',
        referenceKind: 'packages',
        multipleReference: true,
        required: false,
      },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: transportStatusOptions,
        required: true,
      },
    ],
    validate: validateTransport,
  },
  harvests: {
    label: 'Harvests',
    singularLabel: 'Harvest',
    description: 'Review harvested plants and the packages they produced.',
    referenceLabelField: 'harvestLabel',
    columns: [
      { key: 'harvestLabel', label: 'Harvest' },
      { key: 'plantId', label: 'Plant' },
      { key: 'packageId', label: 'Package' },
      { key: 'strainId', label: 'Strain' },
      { key: 'quantity', label: 'Quantity' },
      { key: 'unit', label: 'Unit of measure' },
      { key: 'locationId', label: 'Location' },
    ],
    fields: [
      { key: 'harvestLabel', label: 'Harvest', type: 'text', autoLabelPrefix: 'HRV' },
      { key: 'plantId', label: 'Plant', type: 'select', referenceKind: 'plants', required: true },
      {
        key: 'packageId',
        label: 'Package',
        type: 'select',
        referenceKind: 'packages',
        required: true,
      },
      { key: 'strainId', label: 'Strain', type: 'select', referenceKind: 'strains' },
      {
        key: 'quantity',
        label: 'Quantity',
        type: 'number',
        required: true,
        placeholder: 'Enter quantity',
      },
      {
        key: 'unit',
        label: 'Unit of measure',
        type: 'select',
        options: unitOfMeasureOptions,
        defaultValue: '',
        required: true,
      },
      {
        key: 'locationId',
        label: 'Location',
        type: 'select',
        referenceKind: 'locations',
        required: true,
      },
    ],
  },
};

export function getEntityReferenceData(
  kind: EntityKind,
  definition: EntityDefinition,
  data: MasterDataSeed,
  currentRecordId?: string,
  dateZone: DateZone = 'local',
  dateFormat: DateFormat = 'medium',
): EntityReferenceData {
  const options: Record<string, readonly EntityReferenceOption[]> = {};
  const labels: Record<string, Readonly<Record<string, string>>> = {};
  const kinds: Record<string, EntityKind> = {};
  const targets: Record<string, Readonly<Record<string, EntityKind>>> = {};
  const previews: Record<string, Readonly<Record<string, EntityReferencePreview>>> = {};
  if (kind === 'permissions') {
    labels['entityKind'] = Object.fromEntries(
      entityKinds.map((entityKind) => [entityKind, entityLabels[entityKind]]),
    );
  }

  for (const field of definition.fields) {
    const referenceKinds = getFieldReferenceKinds(field);
    if (referenceKinds.length === 0) {
      continue;
    }
    if (field.referenceKind) {
      kinds[field.key] = field.referenceKind;
    }

    const assignedReferenceIds = field.uniqueReference
      ? new Set(
          data[kind]
            .filter((record) => record.id !== currentRecordId)
            .flatMap((record) => {
              const value = record.fields[field.key];
              const referenceKind =
                field.referenceKind ??
                (field.referenceKindField
                  ? field.referenceKindByValue?.[String(record.fields[field.referenceKindField])]
                  : undefined);
              return typeof value === 'string' && value && referenceKind
                ? [`${referenceKind}:${value}`]
                : [];
            }),
        )
      : null;
    const choices = referenceKinds.flatMap((referenceKind) =>
      data[referenceKind].map((record) => {
        const label = getEntityRecordLabel(referenceKind, record, data);
        return {
          value: record.id,
          label,
          optionLabel: getReferenceOptionLabel(field, referenceKind, record, label),
          preview: getEntityRecordPreview(
            referenceKind,
            record,
            data,
            new Set(),
            dateZone,
            dateFormat,
          ),
          kind: referenceKind,
          ...(record.fields['status'] === recordStatuses.inactive ? { disabled: true } : {}),
        };
      }),
    );
    options[field.key] = choices
      .filter(
        (choice) =>
          !(choice.kind === kind && choice.value === currentRecordId) &&
          (!assignedReferenceIds?.has(`${choice.kind}:${choice.value}`) ||
            (currentRecordId !== undefined &&
              data[kind].some(
                (record) =>
                  record.id === currentRecordId &&
                  record.fields[field.key] === choice.value &&
                  (!field.referenceKindField ||
                    field.referenceKindByValue?.[
                      String(record.fields[field.referenceKindField])
                    ] === choice.kind),
              ))),
      )
      .map((choice) => ({
        value: choice.value,
        label: choice.optionLabel,
        ...(choice.disabled ? { disabled: true } : {}),
      }));
    labels[field.key] = Object.fromEntries(
      choices.map((choice) => [choice.value, choice.optionLabel]),
    );
    targets[field.key] = Object.fromEntries(choices.map((choice) => [choice.value, choice.kind]));
    previews[field.key] = Object.fromEntries(
      choices.map((choice) => [choice.value, choice.preview]),
    );
  }

  return { options, labels, kinds, targets, previews };
}

export function getEntityRecordPreview(
  kind: EntityKind,
  record: MasterDataRecord,
  data: MasterDataSeed,
  visited: ReadonlySet<string> = new Set(),
  dateZone: DateZone = 'local',
  dateFormat: DateFormat = 'medium',
): EntityReferencePreview {
  const recordKey = `${kind}:${record.id}`;
  const label = getEntityRecordLabel(kind, record, data);
  const timestampFields = timestampColumns.map((column) => ({
    label: column.label,
    value: fieldDisplayValue(record, column.key, dateZone, dateFormat),
  }));
  if (visited.has(recordKey)) {
    return { label, fields: timestampFields };
  }

  const ancestors = new Set(visited).add(recordKey);
  const definition = entityDefinitions[kind];
  const fields = definition.fields.flatMap((field) => {
    const rawValue = record.fields[field.key];
    if (rawValue === undefined || rawValue === '') {
      return [];
    }

    const referenceKind =
      field.referenceKind ??
      (field.referenceKindField && typeof record.fields[field.referenceKindField] === 'string'
        ? field.referenceKindByValue?.[String(record.fields[field.referenceKindField])]
        : undefined);
    if (referenceKind && typeof rawValue === 'string') {
      return getReferenceIds(field, rawValue).map((referenceId, index) => {
        const continuation = index > 0 ? { continuation: true } : {};
        const referencedRecord = data[referenceKind].find(
          (candidate) => candidate.id === referenceId,
        );
        if (!referencedRecord) {
          return { label: field.label, value: referenceId, ...continuation };
        }

        const referenceLabel = getReferenceOptionLabel(
          field,
          referenceKind,
          referencedRecord,
          getEntityRecordLabel(referenceKind, referencedRecord, data),
        );
        return {
          label: field.label,
          value: referenceLabel,
          ...continuation,
          reference: {
            kind: referenceKind,
            recordId: referencedRecord.id,
            preview: getEntityRecordPreview(
              referenceKind,
              referencedRecord,
              data,
              ancestors,
              dateZone,
              dateFormat,
            ),
          },
        };
      });
    }

    return [
      {
        label: field.label,
        value: field.optionLabels?.[String(rawValue)] ?? String(rawValue),
      },
    ];
  });
  return {
    label,
    fields: [...fields, ...timestampFields],
  };
}

function getReferenceOptionLabel(
  field: EntityField,
  kind: EntityKind,
  record: MasterDataRecord,
  label: string,
): string {
  if (field.referenceOptionDisplay === 'labelWithLicensePlate' && kind === 'vehicles') {
    const plate = record.fields['plate'];
    return typeof plate === 'string' && plate ? `${label} (${plate})` : label;
  }
  return label;
}

export function findRecordReferences(
  kind: EntityKind,
  recordId: string,
  data: MasterDataSeed,
): readonly RecordReference[] {
  return entityKinds.flatMap((sourceKind) => {
    const sourceDefinition = entityDefinitions[sourceKind];
    const referenceFields = sourceDefinition.fields.filter((field) =>
      getFieldReferenceKinds(field).includes(kind),
    );

    return referenceFields.flatMap((field) =>
      data[sourceKind]
        .filter(
          (record) =>
            getReferenceIds(field, record.fields[field.key]).includes(recordId) &&
            (!field.referenceKindField ||
              field.referenceKindByValue?.[String(record.fields[field.referenceKindField])] ===
                kind),
        )
        .map((record) => {
          const labelColumn = sourceDefinition.columns[0];
          if (!labelColumn) {
            throw new Error(`Reference entity ${sourceKind} has no display column.`);
          }

          return {
            entityKind: sourceKind,
            entityLabel: sourceDefinition.singularLabel,
            recordId: record.id,
            recordLabel: getEntityRecordLabel(sourceKind, record, data),
            fieldLabel: field.referenceKindField
              ? entityDefinitions[kind].singularLabel
              : field.label,
          };
        }),
    );
  });
}

export function getEntityRecordLabel(
  kind: EntityKind,
  record: MasterDataRecord,
  data: MasterDataSeed,
): string {
  const definition = entityDefinitions[kind];
  const labelFields = Array.isArray(definition.referenceLabelField)
    ? definition.referenceLabelField
    : [definition.referenceLabelField];

  return labelFields
    .map((key) => {
      const value = key === 'id' ? record.id : record.fields[key];
      if (value === undefined || value === '') {
        return '';
      }
      if (kind === 'permissions' && key === 'entityKind') {
        return entityLabels[String(value) as EntityKind] ?? String(value);
      }

      const field = definition.fields.find((candidate) => candidate.key === key);
      const referenceKind =
        field?.referenceKind ??
        (field?.referenceKindField && typeof record.fields[field.referenceKindField] === 'string'
          ? field.referenceKindByValue?.[String(record.fields[field.referenceKindField])]
          : undefined);
      if (referenceKind && typeof value === 'string') {
        const referencedRecord = data[referenceKind].find((candidate) => candidate.id === value);
        if (referencedRecord) {
          return getEntityRecordLabel(referenceKind, referencedRecord, data);
        }
      }

      return String(value);
    })
    .filter(Boolean)
    .join(' ');
}

export function validateTagAssignment(
  fields: Readonly<Record<string, EntityValue>>,
  data?: MasterDataSeed,
  currentRecordId?: string,
): string | null {
  const assignedEntity = fields['assignedEntity'];
  const assignedId = fields['assignedId'];
  if (!data || !assignedEntity || !assignedId) return null;

  return data.tags.some(
    (tag) =>
      tag.id !== currentRecordId &&
      tag.fields['assignedEntity'] === assignedEntity &&
      tag.fields['assignedId'] === assignedId,
  )
    ? 'This record is already assigned to another tag.'
    : null;
}

function hasZeroPackageQuantity(value: EntityValue | undefined): boolean {
  return (
    (typeof value === 'number' && value === 0) ||
    (typeof value === 'string' && value.trim() !== '' && Number(value) === 0)
  );
}

export function isPackageFinishable(record: MasterDataRecord): boolean {
  const status = record.fields['status'];
  return (
    typeof status === 'string' &&
    status !== '' &&
    status !== packageStatuses.finished &&
    status !== packageStatuses.transporting &&
    status !== packageStatuses.transported &&
    hasZeroPackageQuantity(record.fields['quantity'])
  );
}

export function validatePackage(
  fields: Readonly<Record<string, EntityValue>>,
  data?: MasterDataSeed,
  currentRecordId?: string,
): string | null {
  if (fields['status'] !== packageStatuses.finished) return null;
  if (!hasZeroPackageQuantity(fields['quantity'])) {
    return 'Only packages with zero quantity can be finished.';
  }
  const previous = data?.packages.find((record) => record.id === currentRecordId);
  if (
    previous &&
    (previous.fields['status'] === packageStatuses.transporting ||
      previous.fields['status'] === packageStatuses.transported)
  ) {
    return 'Transporting or transported packages cannot be finished.';
  }
  return null;
}

export function calculateTransportPrice(
  fields: Readonly<Record<string, EntityValue>>,
  data: MasterDataSeed,
): number {
  if (fields['type'] !== transportTypes.wholesale) {
    return 0;
  }

  const packageIds =
    typeof fields['packageIds'] === 'string' ? splitReferenceIds(fields['packageIds']) : [];
  return packageIds.reduce((total, packageId) => {
    const packageRecord = data.packages.find((record) => record.id === packageId);
    const itemId = packageRecord?.fields['itemId'];
    const item =
      typeof itemId === 'string' ? data.items.find((record) => record.id === itemId) : undefined;
    const itemPrice = Number(item?.fields['price'] ?? 0);
    const quantity = Number(packageRecord?.fields['quantity'] ?? 0);
    return (
      total +
      (Number.isFinite(itemPrice) ? itemPrice : 0) * (Number.isFinite(quantity) ? quantity : 0)
    );
  }, 0);
}

export function validateTransport(
  fields: Readonly<Record<string, EntityValue>>,
  data?: MasterDataSeed,
  currentRecordId?: string,
): string | null {
  const departure = Date.parse(String(fields['estimatedDeparture'] ?? ''));
  const arrival = Date.parse(String(fields['estimatedArrival'] ?? ''));
  if (!Number.isNaN(departure) && !Number.isNaN(arrival) && arrival <= departure) {
    return 'The estimated arrival must be after the estimated departure.';
  }
  if (!data) {
    return null;
  }

  const idsOf = (value: EntityValue | undefined) =>
    typeof value === 'string' ? splitReferenceIds(value) : [];
  const currentTransport = data.transports.find((transport) => transport.id === currentRecordId);
  const alreadyIncluded = new Set(idsOf(currentTransport?.fields['packageIds']));
  const claimed = new Set(
    data.transports
      .filter(
        (transport) =>
          transport.id !== currentRecordId &&
          (transport.fields['status'] === transportStatuses.scheduled ||
            transport.fields['status'] === transportStatuses.inProgress),
      )
      .flatMap((transport) => idsOf(transport.fields['packageIds'])),
  );
  for (const id of idsOf(fields['packageIds'])) {
    if (alreadyIncluded.has(id) && currentTransport?.fields['status'] === fields['status']) {
      continue;
    }
    if (claimed.has(id)) {
      return 'A selected package is already part of another open transport.';
    }
    if (
      alreadyIncluded.has(id) &&
      (currentTransport?.fields['status'] === transportStatuses.scheduled ||
        currentTransport?.fields['status'] === transportStatuses.inProgress)
    ) {
      continue;
    }
    const record = data.packages.find((candidate) => candidate.id === id);
    if (record?.fields['status'] !== packageStatuses.active) {
      return 'Only active packages can be transported.';
    }
  }
  return null;
}

function validateRolePermissionAssignments(
  fields: Readonly<Record<string, EntityValue>>,
  data?: MasterDataSeed,
): string | null {
  if (!data) {
    return null;
  }

  const selectedIds = new Set(
    typeof fields['permissions'] === 'string' ? splitReferenceIds(fields['permissions']) : [],
  );
  const selectedPermissions = data.permissions.filter((permission) =>
    selectedIds.has(permission.id),
  );
  const readableEntities = new Set(
    selectedPermissions
      .filter(
        (permission) =>
          permission.fields['action'] === 'Read' &&
          permission.fields['status'] === recordStatuses.active,
      )
      .map((permission) => permission.fields['entityKind']),
  );
  const entitiesWithoutRead = new Set(
    selectedPermissions
      .filter(
        (permission) =>
          ['Create', 'Update', 'Delete'].includes(String(permission.fields['action'])) &&
          permission.fields['status'] === recordStatuses.active &&
          !readableEntities.has(permission.fields['entityKind']),
      )
      .map((permission) => permission.fields['entityKind']),
  );
  if (entitiesWithoutRead.size === 0) {
    return null;
  }

  const names = [...entitiesWithoutRead]
    .map((kind) => entityLabels[String(kind) as EntityKind] ?? String(kind))
    .join(', ');
  return `Read permission is required for ${names} before assigning Create, Update, or Delete permissions.`;
}

function validatePermissionConfiguration(
  fields: Readonly<Record<string, EntityValue>>,
  data?: MasterDataSeed,
  currentRecordId?: string,
): string | null {
  const entityKind = fields['entityKind'];
  const action = fields['action'];
  if (
    !data ||
    typeof entityKind !== 'string' ||
    !isEntityKind(entityKind) ||
    typeof action !== 'string' ||
    !crudActions.includes(action as CrudAction)
  ) {
    return null;
  }

  const duplicate = data.permissions.some(
    (permission) =>
      permission.id !== currentRecordId &&
      permission.fields['entityKind'] === entityKind &&
      permission.fields['action'] === action,
  );
  if (duplicate) {
    return `A ${action} permission for ${entityLabels[entityKind]} already exists.`;
  }

  const updatedPermission: MasterDataRecord = {
    id: currentRecordId ?? 'permission-new',
    fields,
  };
  const updatedPermissions = currentRecordId
    ? data.permissions.map((permission) =>
        permission.id === currentRecordId ? updatedPermission : permission,
      )
    : [...data.permissions, updatedPermission];
  for (const role of data.roles) {
    const roleError = validateRolePermissionAssignments(role.fields, {
      ...data,
      permissions: updatedPermissions,
    });
    if (roleError) {
      const roleName = role.fields['roleName'];
      return `This change would invalidate role "${String(roleName ?? role.id)}": ${roleError}`;
    }
  }
  return null;
}

function getFieldReferenceKinds(field: EntityField): readonly EntityKind[] {
  if (field.referenceKind) {
    return [field.referenceKind];
  }
  return [...new Set(Object.values(field.referenceKindByValue ?? {}))];
}

export function isEntityKind(value: string | null): value is EntityKind {
  return value !== null && entityKinds.some((kind) => kind === value);
}

export function filterRecords(
  records: readonly MasterDataRecord[],
  query: string,
  dateZone: DateZone = 'local',
  dateFormat: DateFormat = 'medium',
): readonly MasterDataRecord[] {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) {
    return records;
  }

  return records.filter((record) =>
    [
      record.id,
      ...Object.entries(record.fields).flatMap(([key, value]) =>
        isTimestampField(key)
          ? [String(value), formatFieldValue(key, value, dateZone, dateFormat)]
          : [String(value)],
      ),
    ].some((value) => value.toLowerCase().includes(normalizedQuery)),
  );
}

export function filterRecordsByColumns(
  records: readonly MasterDataRecord[],
  filters: EntityColumnFilters,
  labels: EntityReferenceData['labels'] = {},
  dateZone: DateZone = 'local',
  dateFormat: DateFormat = 'medium',
): readonly MasterDataRecord[] {
  const activeFilters = Object.entries(filters).filter(([, filter]) =>
    isColumnFilterActive(filter),
  );
  if (activeFilters.length === 0) {
    return records;
  }

  return records.filter((record) =>
    activeFilters.every(([key, filter]) =>
      matchesColumnFilter(record, key, filter, labels, dateZone, dateFormat),
    ),
  );
}

function matchesColumnFilter(
  record: MasterDataRecord,
  key: string,
  filter: EntityColumnFilter,
  labels: EntityReferenceData['labels'],
  dateZone: DateZone,
  dateFormat: DateFormat,
): boolean {
  const rawValue = record.fields[key];
  switch (filter.type) {
    case 'multiSelect':
      return matchesMultiSelectFilter(rawValue, filter, labels[key]);
    case 'numberRange':
      return matchesNumberRangeFilter(rawValue, filter);
    case 'dateRange':
      return matchesDateRangeFilter(rawValue, filter, dateZone);
    case 'text':
      return matchesTextFilter(record, key, filter.conditions, labels, dateZone, dateFormat);
  }
}

function matchesMultiSelectFilter(
  rawValue: EntityValue | undefined,
  filter: Extract<EntityColumnFilter, { type: 'multiSelect' }>,
  labels: EntityReferenceData['labels'][string],
): boolean {
  const value = rawValue === undefined || rawValue === '' ? '' : String(rawValue);
  const values =
    value.includes('|') || (labels && value.includes(',')) ? splitReferenceIds(value) : [value];
  return values.some((candidate) => filter.values.includes(candidate));
}

function matchesNumberRangeFilter(
  rawValue: EntityValue | undefined,
  filter: Extract<EntityColumnFilter, { type: 'numberRange' }>,
): boolean {
  const numericValue =
    typeof rawValue === 'number'
      ? rawValue
      : typeof rawValue === 'string' && rawValue.trim()
        ? Number(rawValue)
        : Number.NaN;
  return (
    Number.isFinite(numericValue) &&
    (filter.min === null || numericValue >= filter.min) &&
    (filter.max === null || numericValue <= filter.max)
  );
}

function matchesDateRangeFilter(
  rawValue: EntityValue | undefined,
  filter: Extract<EntityColumnFilter, { type: 'dateRange' }>,
  dateZone: DateZone,
): boolean {
  const date = typeof rawValue === 'string' ? calendarDate(rawValue, dateZone) : null;
  return (
    date !== null &&
    !isDateRangeInvalid(filter) &&
    (filter.from === null || date >= filter.from) &&
    (filter.to === null || date <= filter.to)
  );
}

function matchesTextFilter(
  record: MasterDataRecord,
  key: string,
  conditions: readonly TextFilterCondition[],
  labels: EntityReferenceData['labels'],
  dateZone: DateZone,
  dateFormat: DateFormat,
): boolean {
  const value = displayRecordField(record, key, labels, dateZone, dateFormat)
    .trim()
    .toLocaleLowerCase();
  return (
    conditions
      .filter((condition) => condition.value.trim().length > 0)
      .reduce<boolean | null>((result, condition) => {
        const matches = matchesTextCondition(value, condition);
        if (result === null) return matches;
        return condition.join === 'or' ? result || matches : result && matches;
      }, null) ?? true
  );
}

export function getEntityColumnFilterDefinitions(
  definition: EntityDefinition,
  referenceData: EntityReferenceData,
): readonly EntityColumnFilterDefinition[] {
  return definition.columns.map((column) => {
    if (isDateFilterField(column.key)) {
      return { key: column.key, label: column.label, type: 'dateRange' };
    }

    const field = definition.fields.find((candidate) => candidate.key === column.key);
    if (field?.type === 'number') {
      return { key: column.key, label: column.label, type: 'numberRange' };
    }

    const referenceLabels = referenceData.labels[column.key];
    if (field?.referenceKind || field?.referenceKindField) {
      return {
        key: column.key,
        label: column.label,
        type: 'multiSelect',
        options: [
          ...Object.entries(referenceLabels ?? {}).map(([value, label]) => ({ value, label })),
          ...(!field.required ? [{ value: '', label: 'No value' }] : []),
        ],
      };
    }

    if (field?.options) {
      return {
        key: column.key,
        label: column.label,
        type: 'multiSelect',
        options: [
          ...field.options.map((value) => ({
            value,
            label: field.optionLabels?.[value] ?? value,
          })),
          ...(!field.required ? [{ value: '', label: 'No value' }] : []),
        ],
      };
    }

    return { key: column.key, label: column.label, type: 'text' };
  });
}

export function isColumnFilterActive(filter: EntityColumnFilter): boolean {
  switch (filter.type) {
    case 'text':
      return filter.conditions.some((condition) => condition.value.trim().length > 0);
    case 'multiSelect':
      return filter.values.length > 0;
    case 'numberRange':
      return filter.min !== null || filter.max !== null;
    case 'dateRange':
      return filter.from !== null || filter.to !== null;
  }
}

export function sortRecords(
  records: readonly MasterDataRecord[],
  sort: EntitySortState | null,
  labels: EntityReferenceData['labels'] = {},
): readonly MasterDataRecord[] {
  if (!sort) {
    return records;
  }

  const direction = sort.direction === 'asc' ? 1 : -1;
  return records
    .map((record, index) => ({ record, index }))
    .sort((left, right) => {
      const leftRawValue = left.record.fields[sort.key];
      const rightRawValue = right.record.fields[sort.key];
      const leftValue = displayRecordField(left.record, sort.key, labels);
      const rightValue = displayRecordField(right.record, sort.key, labels);
      if (!leftValue && rightValue) {
        return 1;
      }
      if (leftValue && !rightValue) {
        return -1;
      }

      const comparison =
        isTimestampField(sort.key) &&
        typeof leftRawValue === 'string' &&
        typeof rightRawValue === 'string'
          ? leftRawValue.localeCompare(rightRawValue)
          : typeof leftRawValue === 'number' && typeof rightRawValue === 'number'
            ? leftRawValue - rightRawValue
            : leftValue.localeCompare(rightValue, undefined, {
                numeric: true,
                sensitivity: 'base',
              });
      return comparison === 0 ? left.index - right.index : comparison * direction;
    })
    .map(({ record }) => record);
}

export function paginateRecords(
  records: readonly MasterDataRecord[],
  pageSize: TablePageSize,
  pageIndex: number,
): readonly MasterDataRecord[] {
  if (pageSize === 'all') {
    return records;
  }

  const startIndex = Math.max(0, pageIndex) * pageSize;
  return records.slice(startIndex, startIndex + pageSize);
}

function displayRecordField(
  record: MasterDataRecord,
  key: string,
  labels: EntityReferenceData['labels'],
  dateZone: DateZone = 'local',
  dateFormat: DateFormat = 'medium',
): string {
  const value = record.fields[key];
  if (key === 'id') {
    return record.id;
  }
  if (value === undefined || value === '') {
    return '';
  }
  const rawValue = formatFieldValue(key, value, dateZone, dateFormat);
  return resolveDisplayLabel(key, rawValue, labels);
}

export function fieldDisplayValue(
  record: MasterDataRecord,
  key: string,
  dateZone: DateZone = 'local',
  dateFormat: DateFormat = 'medium',
): string {
  if (key === 'id') {
    return record.id;
  }
  const value = record.fields[key];
  return value === undefined || value === ''
    ? '—'
    : formatFieldValue(key, value, dateZone, dateFormat);
}

export function displayRecordValue(
  record: MasterDataRecord,
  key: string,
  labels: EntityReferenceData['labels'],
  dateZone: DateZone = 'local',
  dateFormat: DateFormat = 'medium',
): string {
  const rawValue = fieldDisplayValue(record, key, dateZone, dateFormat);
  return resolveDisplayLabel(key, rawValue, labels);
}

function resolveDisplayLabel(
  key: string,
  rawValue: string,
  labels: EntityReferenceData['labels'],
): string {
  if (labels[key] && rawValue.includes(',')) {
    return splitReferenceIds(rawValue)
      .map((id) => labels[key]?.[id] ?? id)
      .join(', ');
  }
  return labels[key]?.[rawValue] ?? rawValue;
}

export function splitReferenceIds(value: string): readonly string[] {
  return value
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
}

function getReferenceIds(field: EntityField, value: EntityValue | undefined): readonly string[] {
  if (typeof value !== 'string' || value === '') {
    return [];
  }
  return field.multipleReference ? splitReferenceIds(value) : [value];
}

export function getEditableFields(definition: EntityDefinition): readonly EntityField[] {
  return definition.fields.filter((field) => !field.autoLabelPrefix && !field.readOnly);
}

export function normalizeFormValues(
  definition: EntityDefinition,
  rawValues: Readonly<Record<string, string>>,
): Readonly<Record<string, EntityValue>> {
  return Object.fromEntries(
    getEditableFields(definition).map((field) => [
      field.key,
      field.type === 'number' && rawValues[field.key] !== ''
        ? Number(rawValues[field.key])
        : field.type === 'datetime'
          ? fromDateTimeInput(rawValues[field.key])
          : rawValues[field.key].trim(),
    ]),
  );
}

function validateStrainPercentages(fields: Readonly<Record<string, EntityValue>>): string | null {
  if (fields['species'] !== strainSpecies.hybrid) {
    return null;
  }

  const sativaValue = fields['sativaPercentage'];
  const indicaValue = fields['indicaPercentage'];
  if (
    sativaValue === undefined ||
    sativaValue === '' ||
    indicaValue === undefined ||
    indicaValue === ''
  ) {
    return null;
  }

  const sativa = Number(sativaValue);
  const indica = Number(indicaValue);
  if (
    !Number.isFinite(sativa) ||
    !Number.isFinite(indica) ||
    sativa < 0 ||
    indica < 0 ||
    sativa > 100 ||
    indica > 100
  ) {
    return 'Each percentage must be between 0 and 100.';
  }

  if (sativa === 100 || indica === 100) {
    if (sativa === 100 && indica === 100) {
      return 'Sativa and Indica are both 100%; select Sativa or Indica in the Species dropdown instead of Hybrid.';
    }
    return sativa === 100
      ? 'Sativa is 100%; select Sativa in the Species dropdown instead of Hybrid.'
      : 'Indica is 100%; select Indica in the Species dropdown instead of Hybrid.';
  }

  return Math.abs(sativa + indica - 100) < 1e-9
    ? null
    : 'Sativa and Indica percentages must add up to 100%.';
}
