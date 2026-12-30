import { computed, inject, Service, signal } from '@angular/core';
import { AuthService } from '../../../../core/services/auth-service/auth.service';
import {
  EntityColumnFilter,
  EntityColumnFilters,
  EntityKind,
  entityDefinitions,
  getEntityColumnFilterDefinitions,
  getWorkspaceColumns,
  isEntityKind,
  isFilterJoin,
  isFilterOperator,
} from '../../../../domain/master-data';

export interface FilterPreset {
  readonly id: string;
  readonly name: string;
  readonly kind: EntityKind;
  readonly query: string;
  readonly filters: EntityColumnFilters;
  readonly favorite: boolean;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isTextCondition(value: unknown): boolean {
  return (
    isObject(value) &&
    typeof value['operator'] === 'string' &&
    isFilterOperator(value['operator']) &&
    typeof value['join'] === 'string' &&
    isFilterJoin(value['join']) &&
    typeof value['value'] === 'string'
  );
}

function isNullableNumber(value: unknown): boolean {
  return value === null || (typeof value === 'number' && Number.isFinite(value));
}

function isNullableString(value: unknown): boolean {
  return value === null || typeof value === 'string';
}

function isRangeFilter(value: Record<string, unknown>): boolean {
  if (value['type'] === 'numberRange')
    return isNullableNumber(value['min']) && isNullableNumber(value['max']);
  if (value['type'] === 'dateRange')
    return isNullableString(value['from']) && isNullableString(value['to']);
  return false;
}

function isFilter(value: unknown): value is EntityColumnFilter {
  if (!isObject(value)) return false;
  switch (value['type']) {
    case 'text':
      return Array.isArray(value['conditions']) && value['conditions'].every(isTextCondition);
    case 'multiSelect':
      return (
        Array.isArray(value['values']) &&
        value['values'].every((item: unknown) => typeof item === 'string')
      );
    default:
      return isRangeFilter(value);
  }
}

function hasPresetIdentity(value: Record<string, unknown>): boolean {
  return (
    typeof value['id'] === 'string' &&
    !!value['id'] &&
    typeof value['name'] === 'string' &&
    !!value['name'].trim() &&
    typeof value['query'] === 'string' &&
    typeof value['favorite'] === 'boolean'
  );
}

function isPreset(value: unknown): value is FilterPreset {
  if (
    !isObject(value) ||
    !hasPresetIdentity(value) ||
    typeof value['kind'] !== 'string' ||
    !isEntityKind(value['kind']) ||
    !isObject(value['filters'])
  )
    return false;
  const definition = entityDefinitions[value['kind']];
  const definitions = getEntityColumnFilterDefinitions(
    { ...definition, columns: getWorkspaceColumns(definition) },
    { options: {}, labels: {}, kinds: {}, targets: {}, previews: {} },
  );
  return Object.entries(value['filters']).every(
    ([key, filter]) =>
      isFilter(filter) &&
      definitions.some((entry) => entry.key === key && entry.type === filter.type),
  );
}

@Service()
export class FilterPresetsService {
  private readonly auth = inject(AuthService);
  private readonly revision = signal(0);
  readonly presets = computed<readonly FilterPreset[]>(() => {
    this.revision();
    const employee = this.auth.employee();
    if (!employee) return [];
    const stored = localStorage.getItem(this.key(employee.id));
    if (stored === null) return [];
    const parsed: unknown = JSON.parse(stored);
    if (
      !Array.isArray(parsed) ||
      !parsed.every(isPreset) ||
      new Set(parsed.map((preset) => preset.id)).size !== parsed.length
    ) {
      throw new Error('Stored filter presets are invalid.');
    }
    return parsed;
  });

  save(preset: Omit<FilterPreset, 'id'> & { readonly id?: string }): void {
    if (!this.auth.hasPermission(preset.kind, 'Read'))
      throw new Error('You cannot manage filters for this workspace.');
    const next = { ...preset, id: preset.id ?? crypto.randomUUID(), name: preset.name.trim() };
    if (!isPreset(next)) throw new Error('Filter preset is invalid.');
    const current = this.presets();
    if (preset.id && !current.some((item) => item.id === preset.id))
      throw new Error('Filter preset not found.');
    this.write(
      preset.id ? current.map((item) => (item.id === preset.id ? next : item)) : [...current, next],
    );
  }

  remove(id: string): void {
    const preset = this.presets().find((item) => item.id === id);
    if (!preset || !this.auth.hasPermission(preset.kind, 'Read'))
      throw new Error('Filter preset not found.');
    this.write(this.presets().filter((item) => item.id !== id));
  }

  private write(presets: readonly FilterPreset[]): void {
    const employee = this.auth.employee();
    if (!employee) throw new Error('Sign in before changing filter presets.');
    localStorage.setItem(this.key(employee.id), JSON.stringify(presets));
    this.revision.update((revision) => revision + 1);
  }

  private key(employeeId: string): string {
    return `crest.filter-presets.${employeeId}`;
  }
}
