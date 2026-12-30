import { computed, inject, Service, signal } from '@angular/core';
import { AuthService } from '../../../../core/services/auth-service/auth.service';
import {
  EntityColumn,
  EntityKind,
  entityDefinitions,
  getWorkspaceColumns,
  isEntityKind,
  TablePageSize,
  tablePageSizeOptions,
} from '../../../../domain/master-data';

export interface ColumnPreference {
  readonly key: string;
  readonly visible: boolean;
}

export interface AppSettings {
  readonly pageSize: TablePageSize;
  readonly sidebarCollapsed: boolean;
  readonly filtersOpen: boolean;
  readonly compactRows: boolean;
  readonly stripedRows: boolean;
  readonly dateZone: 'local' | 'utc';
  readonly dateFormat: 'medium' | 'short';
  readonly reduceMotion: boolean;
  readonly columns: Partial<Record<EntityKind, readonly ColumnPreference[]>>;
}

export const defaultSettings: AppSettings = {
  pageSize: 10,
  sidebarCollapsed: false,
  filtersOpen: false,
  compactRows: false,
  stripedRows: true,
  dateZone: 'local',
  dateFormat: 'medium',
  reduceMotion: false,
  columns: {},
};

export function resolveColumns(
  columns: readonly EntityColumn[],
  saved: readonly ColumnPreference[] | undefined,
): readonly ColumnPreference[] {
  const known = new Set(columns.map((column) => column.key));
  const seen = new Set<string>();
  const ordered = (saved ?? []).filter((column) => {
    if (!known.has(column.key) || seen.has(column.key)) return false;
    seen.add(column.key);
    return true;
  });
  return [
    ...ordered,
    ...columns
      .filter((column) => !seen.has(column.key))
      .map((column) => ({ key: column.key, visible: true })),
  ];
}

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

interface ValidSettingsValue {
  readonly pageSize: TablePageSize;
  readonly sidebarCollapsed: boolean;
  readonly filtersOpen: boolean;
  readonly compactRows: boolean;
  readonly stripedRows: boolean;
  readonly dateZone: AppSettings['dateZone'];
  readonly dateFormat: AppSettings['dateFormat'];
  readonly reduceMotion: boolean;
  readonly columns: Record<string, unknown>;
}

function isValidSettingsValue(value: unknown): value is ValidSettingsValue {
  if (!isObject(value)) {
    return false;
  }
  return (
    tablePageSizeOptions.some((size) => size === value['pageSize']) &&
    typeof value['sidebarCollapsed'] === 'boolean' &&
    typeof value['filtersOpen'] === 'boolean' &&
    typeof value['compactRows'] === 'boolean' &&
    typeof value['stripedRows'] === 'boolean' &&
    (value['dateZone'] === 'local' || value['dateZone'] === 'utc') &&
    (value['dateFormat'] === 'medium' || value['dateFormat'] === 'short') &&
    typeof value['reduceMotion'] === 'boolean' &&
    isObject(value['columns'])
  );
}

function isColumnPreference(value: unknown): value is ColumnPreference {
  return (
    isObject(value) && typeof value['key'] === 'string' && typeof value['visible'] === 'boolean'
  );
}

function isColumnPreferences(value: unknown): value is ColumnPreference[] {
  return Array.isArray(value) && value.every(isColumnPreference);
}

function parseColumnPreferences(rawColumns: Record<string, unknown>): AppSettings['columns'] {
  const columns: AppSettings['columns'] = {};
  for (const [kind, entries] of Object.entries(rawColumns)) {
    if (!isEntityKind(kind) || !isColumnPreferences(entries)) {
      throw new Error('Stored column settings are invalid.');
    }
    const resolved = resolveColumns(getWorkspaceColumns(entityDefinitions[kind]), entries);
    if (!resolved.some((entry) => entry.visible)) {
      throw new Error(`At least one column must be visible for ${kind}.`);
    }
    columns[kind] = resolved;
  }
  return columns;
}

function parseSettings(value: unknown): AppSettings {
  if (!isValidSettingsValue(value)) {
    throw new Error('Stored application settings are invalid.');
  }
  const columns = parseColumnPreferences(value.columns);
  return {
    pageSize: value.pageSize,
    sidebarCollapsed: value.sidebarCollapsed,
    filtersOpen: value.filtersOpen,
    compactRows: value.compactRows,
    stripedRows: value.stripedRows,
    dateZone: value.dateZone,
    dateFormat: value.dateFormat,
    reduceMotion: value.reduceMotion,
    columns,
  };
}

@Service()
export class SettingsService {
  private readonly auth = inject(AuthService);
  private readonly revision = signal(0);
  readonly settings = computed(() => {
    this.revision();
    const employee = this.auth.employee();
    if (!employee) return defaultSettings;
    const stored = localStorage.getItem(this.key(employee.id));
    if (stored === null) return defaultSettings;
    return parseSettings(JSON.parse(stored));
  });

  update(changes: Partial<AppSettings>): void {
    const employee = this.auth.employee();
    if (!employee) throw new Error('Sign in before changing settings.');
    const settings = parseSettings({ ...this.settings(), ...changes });
    localStorage.setItem(this.key(employee.id), JSON.stringify(settings));
    this.revision.update((revision) => revision + 1);
  }

  reset(): void {
    const employee = this.auth.employee();
    if (!employee) throw new Error('Sign in before resetting settings.');
    localStorage.removeItem(this.key(employee.id));
    this.revision.update((revision) => revision + 1);
  }

  private key(employeeId: string): string {
    return `crest.settings.${employeeId}`;
  }
}
