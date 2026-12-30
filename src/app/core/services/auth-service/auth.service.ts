import { computed, inject, Service, signal } from '@angular/core';
import {
  CrudAction,
  EntityKind,
  MasterDataRecord,
  recordStatuses,
  splitReferenceIds,
} from '../../../domain/master-data';
import { MASTER_DATA_REPOSITORY } from '../master-data-store/master-data.store';
import {
  createCredential,
  formatCode,
  matchesCredential,
  normalizeCode,
  StoredCredential,
  validateNewPassword,
} from '../../../auth/credentials';

export const AUTH_SESSION_KEY = 'crest.employee-session';
export const DEMO_LOGIN_PASSWORD = 'CrestDemo2026!';
export const CREDENTIALS_KEY = 'crest.credentials';
export const AUTH_CODES_KEY = 'crest.auth-codes';
export const AUTH_CODE_LIFETIME_MS = 15 * 60 * 1000;
export const AUTH_CODE_MAX_ATTEMPTS = 5;

export type AuthCodePurpose = 'reset' | 'activation';

export type AuthCodeRequestResult =
  | { readonly status: 'issued'; readonly code: string }
  | { readonly status: 'unknown-employee' }
  | { readonly status: 'already-activated' };

interface PendingCode {
  readonly purpose: AuthCodePurpose;
  readonly code: string;
  readonly expiresAt: number;
  readonly attempts: number;
}

function readJson(key: string): Record<string, unknown> {
  const stored = localStorage.getItem(key);
  if (stored === null) return {};
  const parsed: unknown = JSON.parse(stored);
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`Stored ${key} data is invalid.`);
  }
  return Object.fromEntries(Object.entries(parsed));
}

function isCredential(value: unknown): value is StoredCredential {
  return (
    value !== null &&
    typeof value === 'object' &&
    'salt' in value &&
    typeof value.salt === 'string' &&
    'hash' in value &&
    typeof value.hash === 'string'
  );
}

function isPendingCode(value: unknown): value is PendingCode {
  return (
    value !== null &&
    typeof value === 'object' &&
    'purpose' in value &&
    (value.purpose === 'reset' || value.purpose === 'activation') &&
    'code' in value &&
    typeof value.code === 'string' &&
    'expiresAt' in value &&
    typeof value.expiresAt === 'number' &&
    'attempts' in value &&
    typeof value.attempts === 'number'
  );
}

@Service()
export class AuthService {
  private readonly repository = inject(MASTER_DATA_REPOSITORY);
  private readonly employeeId = signal(sessionStorage.getItem(AUTH_SESSION_KEY));

  readonly employee = computed(() => {
    const employeeId = this.employeeId();
    return employeeId
      ? (this.repository
          .list('employees')
          .find(
            (employee) =>
              employee.id === employeeId && employee.fields['status'] === recordStatuses.active,
          ) ?? null)
      : null;
  });
  readonly roleName = computed(() => {
    const roleId = this.employee()?.fields['roleId'];
    const name = this.repository.list('roles').find((role) => role.id === roleId)?.fields[
      'roleName'
    ];
    return typeof name === 'string' ? name : '';
  });
  readonly isAuthenticated = computed(() => this.employee() !== null);

  login(email: string, password: string): boolean {
    const employee = this.findActiveEmployee(email);
    if (!employee) {
      return false;
    }

    const credential = this.readCredential(employee.id);
    const valid = credential
      ? matchesCredential(password, credential)
      : password === DEMO_LOGIN_PASSWORD;
    if (!valid) {
      return false;
    }

    sessionStorage.setItem(AUTH_SESSION_KEY, employee.id);
    this.employeeId.set(employee.id);
    return true;
  }

  /** Issues a single-use code. With no mail server, the caller displays it to the user. */
  requestCode(email: string, purpose: AuthCodePurpose): AuthCodeRequestResult {
    const employee = this.findActiveEmployee(email);
    if (!employee) {
      return { status: 'unknown-employee' };
    }
    if (purpose === 'activation' && this.readCredential(employee.id)) {
      return { status: 'already-activated' };
    }

    const code = formatCode(crypto.getRandomValues(new Uint8Array(8)));
    this.writeCode(employee.id, {
      purpose,
      code: normalizeCode(code),
      expiresAt: Date.now() + AUTH_CODE_LIFETIME_MS,
      attempts: 0,
    });
    return { status: 'issued', code };
  }

  /** Returns an error message, or null when the password was set. */
  completeWithCode(
    email: string,
    purpose: AuthCodePurpose,
    code: string,
    password: string,
    confirmation: string,
  ): string | null {
    const invalid = 'The code is invalid or has expired. Request a new one.';
    const employee = this.findActiveEmployee(email);
    const pending = employee ? this.readCode(employee.id) : null;
    if (!employee || !pending || pending.purpose !== purpose || pending.expiresAt < Date.now()) {
      if (employee) this.deleteCode(employee.id);
      return invalid;
    }
    if (normalizeCode(code) !== pending.code) {
      if (pending.attempts + 1 >= AUTH_CODE_MAX_ATTEMPTS) {
        this.deleteCode(employee.id);
      } else {
        this.writeCode(employee.id, { ...pending, attempts: pending.attempts + 1 });
      }
      return invalid;
    }

    const passwordError = validateNewPassword(password, confirmation);
    if (passwordError) {
      return passwordError;
    }

    const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
      byte.toString(16).padStart(2, '0'),
    ).join('');
    const credentials = readJson(CREDENTIALS_KEY);
    credentials[employee.id] = createCredential(password, salt);
    localStorage.setItem(CREDENTIALS_KEY, JSON.stringify(credentials));
    this.deleteCode(employee.id);
    return null;
  }

  private findActiveEmployee(email: string): MasterDataRecord | undefined {
    const normalizedEmail = email.trim().toLocaleLowerCase();
    return this.repository
      .list('employees')
      .find(
        (record) =>
          record.fields['status'] === recordStatuses.active &&
          typeof record.fields['email'] === 'string' &&
          record.fields['email'].toLocaleLowerCase() === normalizedEmail,
      );
  }

  private readCredential(employeeId: string): StoredCredential | null {
    const credential = readJson(CREDENTIALS_KEY)[employeeId];
    if (credential === undefined) return null;
    if (!isCredential(credential)) throw new Error('Stored credential is invalid.');
    return credential;
  }

  private readCode(employeeId: string): PendingCode | null {
    const pending = readJson(AUTH_CODES_KEY)[employeeId];
    if (pending === undefined) return null;
    if (!isPendingCode(pending)) throw new Error('Stored authentication code is invalid.');
    return pending;
  }

  private writeCode(employeeId: string, pending: PendingCode): void {
    localStorage.setItem(
      AUTH_CODES_KEY,
      JSON.stringify({ ...readJson(AUTH_CODES_KEY), [employeeId]: pending }),
    );
  }

  private deleteCode(employeeId: string): void {
    const codes = readJson(AUTH_CODES_KEY);
    delete codes[employeeId];
    localStorage.setItem(AUTH_CODES_KEY, JSON.stringify(codes));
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

    const role = this.repository
      .list('roles')
      .find((record) => record.id === roleId && record.fields['status'] === recordStatuses.active);
    const assignedPermissionIds = new Set(
      typeof role?.fields['permissions'] === 'string'
        ? splitReferenceIds(role.fields['permissions'])
        : [],
    );

    return this.repository
      .list('permissions')
      .some(
        (permission: MasterDataRecord) =>
          assignedPermissionIds.has(permission.id) &&
          permission.fields['status'] === recordStatuses.active &&
          permission.fields['entityKind'] === kind &&
          permission.fields['action'] === action,
      );
  }
}
