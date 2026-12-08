import { computed, inject, Service, signal } from '@angular/core';
import {
  CrudAction,
  EntityKind,
  MasterDataRecord,
  recordStatuses,
  splitReferenceIds,
} from '../domain/master-data';
import { MASTER_DATA_REPOSITORY } from '../data/master-data.store';

export const AUTH_SESSION_KEY = 'crest.employee-session';
export const DEMO_LOGIN_PASSWORD = 'CrestDemo2026!';

@Service()
export class AuthService {
  private readonly repository = inject(MASTER_DATA_REPOSITORY);
  private readonly employeeId = signal(sessionStorage.getItem(AUTH_SESSION_KEY));

  readonly employee = computed(() => {
    const employeeId = this.employeeId();
    return employeeId
      ? this.repository.list('employees').find(
          (employee) =>
            employee.id === employeeId && employee.fields['status'] === recordStatuses.active,
        ) ?? null
      : null;
  });
  readonly roleName = computed(() => {
    const roleId = this.employee()?.fields['roleId'];
    const name = this.repository
      .list('roles')
      .find((role) => role.id === roleId)?.fields['roleName'];
    return typeof name === 'string' ? name : '';
  });
  readonly isAuthenticated = computed(() => this.employee() !== null);

  login(email: string, password: string): boolean {
    if (password !== DEMO_LOGIN_PASSWORD) {
      return false;
    }

    const normalizedEmail = email.trim().toLocaleLowerCase();
    const employee = this.repository.list('employees').find(
      (record) =>
        record.fields['status'] === recordStatuses.active &&
        typeof record.fields['email'] === 'string' &&
        record.fields['email'].toLocaleLowerCase() === normalizedEmail,
    );
    if (!employee) {
      return false;
    }

    sessionStorage.setItem(AUTH_SESSION_KEY, employee.id);
    this.employeeId.set(employee.id);
    return true;
  }

  logout(): void {
    sessionStorage.removeItem(AUTH_SESSION_KEY);
    this.employeeId.set(null);
  }

  hasPermission(kind: EntityKind, action: CrudAction): boolean {
    const employee = this.employee();
    const roleId = employee?.fields['roleId'];
    if (typeof roleId !== 'string') {
      return false;
    }

    const role = this.repository.list('roles').find(
      (record) => record.id === roleId && record.fields['status'] === recordStatuses.active,
    );
    const assignedPermissionIds = new Set(
      typeof role?.fields['permissions'] === 'string'
        ? splitReferenceIds(role.fields['permissions'])
        : [],
    );

    return this.repository.list('permissions').some(
      (permission: MasterDataRecord) =>
        assignedPermissionIds.has(permission.id) &&
        permission.fields['status'] === recordStatuses.active &&
        permission.fields['entityKind'] === kind &&
        permission.fields['action'] === action,
    );
  }
}
