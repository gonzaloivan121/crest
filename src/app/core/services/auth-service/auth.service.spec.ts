import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MASTER_DATA_REPOSITORY } from '../master-data-store/master-data.store';
import { EntityKind, MasterDataRecord, recordStatuses } from '../../../domain/master-data';
import {
  AUTH_CODES_KEY,
  AUTH_SESSION_KEY,
  AuthService,
  CREDENTIALS_KEY,
  DEMO_LOGIN_PASSWORD,
} from './auth.service';

describe('AuthService', () => {
  const records: Partial<Record<EntityKind, readonly MasterDataRecord[]>> = {
    employees: [
      {
        id: 'employee-1',
        fields: { email: 'alex@example.com', status: recordStatuses.active, roleId: 'role-1' },
      },
      {
        id: 'employee-2',
        fields: { email: 'inactive@example.com', status: recordStatuses.inactive },
      },
    ],
    roles: [
      {
        id: 'role-1',
        fields: {
          roleName: 'Manager',
          status: recordStatuses.active,
          permissions: 'read-1, write-1',
        },
      },
    ],
    permissions: [
      {
        id: 'read-1',
        fields: { entityKind: 'locations', action: 'Read', status: recordStatuses.active },
      },
      {
        id: 'write-1',
        fields: { entityKind: 'locations', action: 'Update', status: recordStatuses.inactive },
      },
    ],
  };

  beforeEach(() => {
    sessionStorage.removeItem(AUTH_SESSION_KEY);
    localStorage.removeItem(AUTH_CODES_KEY);
    localStorage.removeItem(CREDENTIALS_KEY);
    TestBed.configureTestingModule({
      providers: [
        AuthService,
        {
          provide: MASTER_DATA_REPOSITORY,
          useValue: { list: (kind: EntityKind) => records[kind] ?? [] },
        },
      ],
    });
  });

  afterEach(() => {
    sessionStorage.removeItem(AUTH_SESSION_KEY);
    localStorage.removeItem(AUTH_CODES_KEY);
    localStorage.removeItem(CREDENTIALS_KEY);
  });

  it('authenticates active employees, resolves permissions, and clears the session on logout', () => {
    const service = TestBed.inject(AuthService);
    expect(service.login('inactive@example.com', DEMO_LOGIN_PASSWORD)).toBe(false);
    expect(service.login('alex@example.com', 'wrong')).toBe(false);
    expect(service.login(' ALEX@example.com ', DEMO_LOGIN_PASSWORD)).toBe(true);
    expect(sessionStorage.getItem(AUTH_SESSION_KEY)).toBe('employee-1');
    expect(service.isAuthenticated()).toBe(true);
    expect(service.roleName()).toBe('Manager');
    expect(service.hasPermission('locations', 'Read')).toBe(true);
    expect(service.hasPermission('locations', 'Update')).toBe(false);
    expect(service.hasPermission('plants', 'Read')).toBe(false);

    service.logout();
    expect(service.isAuthenticated()).toBe(false);
    expect(service.hasPermission('locations', 'Read')).toBe(false);
    expect(sessionStorage.getItem(AUTH_SESSION_KEY)).toBeNull();
  });

  it('restores an existing session for an active employee', () => {
    sessionStorage.setItem(AUTH_SESSION_KEY, 'employee-1');
    const service = TestBed.inject(AuthService);

    expect(service.isAuthenticated()).toBe(true);
    expect(service.employee()?.id).toBe('employee-1');
  });

  it('uses a recovery code once and accepts the newly set password', () => {
    const service = TestBed.inject(AuthService);
    const result = service.requestCode('alex@example.com', 'reset');
    expect(result.status).toBe('issued');
    if (result.status !== 'issued') throw new Error('Expected an issued code.');

    expect(
      service.completeWithCode(
        'alex@example.com',
        'reset',
        result.code,
        'NewPassword123',
        'NewPassword123',
      ),
    ).toBeNull();
    expect(service.login('alex@example.com', DEMO_LOGIN_PASSWORD)).toBe(false);
    expect(service.login('alex@example.com', 'NewPassword123')).toBe(true);
    expect(
      service.completeWithCode(
        'alex@example.com',
        'reset',
        result.code,
        'NewPassword123',
        'NewPassword123',
      ),
    ).toContain('invalid or has expired');
  });
});
