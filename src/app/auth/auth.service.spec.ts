import { TestBed } from '@angular/core/testing';
import {
  AUTH_CODES_KEY,
  AUTH_CODE_LIFETIME_MS,
  AUTH_CODE_MAX_ATTEMPTS,
  AUTH_SESSION_KEY,
  AuthService,
  CREDENTIALS_KEY,
  DEMO_LOGIN_PASSWORD,
} from './auth.service';
import { MASTER_DATA_REPOSITORY } from '../data/master-data.store';
import { MasterDataStore } from '../data/master-data.store';
import { recordStatuses } from '../domain/master-data';
import { createCredential } from './credentials';

describe('AuthService', () => {
  beforeEach(() => {
    localStorage.removeItem(CREDENTIALS_KEY);
    localStorage.removeItem(AUTH_CODES_KEY);
    sessionStorage.removeItem(AUTH_SESSION_KEY);
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    localStorage.removeItem(CREDENTIALS_KEY);
    localStorage.removeItem(AUTH_CODES_KEY);
    sessionStorage.removeItem(AUTH_SESSION_KEY);
    TestBed.resetTestingModule();
  });

  it('authenticates active employees, checks stored credentials, and signs out', () => {
    const repository = TestBed.inject(MASTER_DATA_REPOSITORY);
    const employee = repository.list('employees').find(
      (record) => record.fields['status'] === recordStatuses.active,
    );
    if (!employee || typeof employee.fields['email'] !== 'string') {
      throw new Error('An active seeded employee is required.');
    }

    const auth = TestBed.inject(AuthService);
    expect(auth.employee()).toBeNull();
    expect(auth.isAuthenticated()).toBe(false);
    expect(auth.login('missing@example.test', DEMO_LOGIN_PASSWORD)).toBe(false);
    expect(auth.login(employee.fields['email'], 'wrong-password')).toBe(false);
    expect(auth.login(` ${employee.fields['email'].toUpperCase()} `, DEMO_LOGIN_PASSWORD)).toBe(true);
    expect(auth.employee()?.id).toBe(employee.id);
    expect(auth.isAuthenticated()).toBe(true);
    expect(auth.roleName()).not.toBe('');

    localStorage.setItem(CREDENTIALS_KEY, JSON.stringify({
      [employee.id]: createCredential('StoredPassword42', 'salt'),
    }));
    expect(auth.login(employee.fields['email'], DEMO_LOGIN_PASSWORD)).toBe(false);
    expect(auth.login(employee.fields['email'], 'StoredPassword42')).toBe(true);

    auth.logout();
    expect(auth.employee()).toBeNull();
    expect(auth.isAuthenticated()).toBe(false);
    expect(sessionStorage.getItem(AUTH_SESSION_KEY)).toBeNull();
  });

  it('rejects inactive session employees and employees without an active role', () => {
    const store = TestBed.inject(MasterDataStore);
    const employee = store.list('employees')[0];
    store.update('employees', employee.id, { ...employee.fields, status: 'Inactive' });
    sessionStorage.setItem(AUTH_SESSION_KEY, employee.id);
    const inactiveAuth = TestBed.inject(AuthService);
    expect(inactiveAuth.employee()).toBeNull();
    expect(inactiveAuth.roleName()).toBe('');

    sessionStorage.removeItem(AUTH_SESSION_KEY);
    expect(inactiveAuth.hasPermission('packages', 'Read')).toBe(false);
  });

  it('handles role records with no string permission list', () => {
    const store = TestBed.inject(MasterDataStore);
    const employee = store.list('employees')[0];
    const roleId = employee.fields['roleId'];
    if (typeof roleId !== 'string') throw new Error('The seeded employee needs a role.');
    const role = store.list('roles').find((record) => record.id === roleId);
    if (!role) throw new Error('The seeded employee role is missing.');
    store.update('roles', role.id, { ...role.fields, permissions: false });
    sessionStorage.setItem(AUTH_SESSION_KEY, employee.id);

    const auth = TestBed.inject(AuthService);
    expect(auth.hasPermission('packages', 'Read')).toBe(false);
  });

  it('issues activation and reset codes and enforces single-use password completion', () => {
    const repository = TestBed.inject(MASTER_DATA_REPOSITORY);
    const employee = repository.list('employees').find(
      (record) => record.fields['status'] === recordStatuses.active,
    );
    if (!employee || typeof employee.fields['email'] !== 'string') {
      throw new Error('An active seeded employee is required.');
    }
    const email = employee.fields['email'];
    const auth = TestBed.inject(AuthService);

    expect(auth.requestCode('unknown@example.test', 'reset')).toEqual({ status: 'unknown-employee' });
    const activation = auth.requestCode(employee.fields['email'], 'activation');
    expect(activation.status).toBe('issued');
    if (activation.status !== 'issued') throw new Error('Activation code was not issued.');
    expect(auth.completeWithCode(employee.fields['email'], 'activation', activation.code, 'short', 'short'))
      .toContain('at least 12');
    expect(auth.completeWithCode(employee.fields['email'], 'activation', activation.code, 'StrongPassword42', 'different'))
      .toBe('Passwords do not match.');
    expect(auth.completeWithCode(employee.fields['email'], 'activation', activation.code, 'StrongPassword42', 'StrongPassword42'))
      .toBeNull();
    expect(auth.requestCode(employee.fields['email'], 'activation')).toEqual({ status: 'already-activated' });
    expect(auth.login(employee.fields['email'], 'StrongPassword42')).toBe(true);

    const reset = auth.requestCode(employee.fields['email'], 'reset');
    expect(reset.status).toBe('issued');
    if (reset.status !== 'issued') throw new Error('Reset code was not issued.');
    expect(auth.completeWithCode(employee.fields['email'], 'reset', reset.code, 'NewPassword42', 'NewPassword42'))
      .toBeNull();
    expect(auth.completeWithCode(employee.fields['email'], 'reset', reset.code, 'NewPassword42', 'NewPassword42'))
      .toContain('invalid or has expired');
  });

  it('rejects missing and purpose-mismatched pending codes', () => {
    const repository = TestBed.inject(MASTER_DATA_REPOSITORY);
    const employee = repository.list('employees').find(
      (record) => record.fields['status'] === recordStatuses.active,
    );
    if (!employee || typeof employee.fields['email'] !== 'string') {
      throw new Error('An active seeded employee is required.');
    }
    const email = employee.fields['email'];
    const auth = TestBed.inject(AuthService);

    expect(auth.completeWithCode(email, 'reset', 'ABCDEFGH', 'NewPassword42', 'NewPassword42'))
      .toContain('invalid or has expired');
    expect(auth.completeWithCode('unknown@example.test', 'reset', 'ABCDEFGH', 'NewPassword42', 'NewPassword42'))
      .toContain('invalid or has expired');

    const issued = auth.requestCode(email, 'reset');
    if (issued.status !== 'issued') throw new Error('Reset code was not issued.');
    expect(auth.completeWithCode(email, 'activation', issued.code, 'NewPassword42', 'NewPassword42'))
      .toContain('invalid or has expired');
  });

  it('expires codes, removes them after the maximum failed attempts, and rejects malformed storage', () => {
    const repository = TestBed.inject(MASTER_DATA_REPOSITORY);
    const employee = repository.list('employees').find(
      (record) => record.fields['status'] === recordStatuses.active,
    );
    if (!employee || typeof employee.fields['email'] !== 'string') {
      throw new Error('An active seeded employee is required.');
    }
    const email = employee.fields['email'];
    const auth = TestBed.inject(AuthService);
    const expiredCode = {
      purpose: 'reset',
      code: 'ABCDEFGH',
      expiresAt: Date.now() - AUTH_CODE_LIFETIME_MS,
      attempts: 0,
    };
    localStorage.setItem(AUTH_CODES_KEY, JSON.stringify({ [employee.id]: expiredCode }));
    expect(auth.completeWithCode(employee.fields['email'], 'reset', 'ABCDEFGH', 'NewPassword42', 'NewPassword42'))
      .toContain('invalid or has expired');
    expect(JSON.parse(localStorage.getItem(AUTH_CODES_KEY) ?? '{}')).toEqual({});

    const pending = auth.requestCode(employee.fields['email'], 'reset');
    if (pending.status !== 'issued') throw new Error('Reset code was not issued.');
    for (let attempt = 0; attempt < AUTH_CODE_MAX_ATTEMPTS; attempt += 1) {
      expect(auth.completeWithCode(employee.fields['email'], 'reset', 'WRONGCODE', 'NewPassword42', 'NewPassword42'))
        .toContain('invalid or has expired');
    }
    expect(JSON.parse(localStorage.getItem(AUTH_CODES_KEY) ?? '{}')).toEqual({});

    localStorage.setItem(CREDENTIALS_KEY, '[]');
    expect(() => auth.login(email, DEMO_LOGIN_PASSWORD))
      .toThrow(`Stored ${CREDENTIALS_KEY} data is invalid.`);
    localStorage.setItem(CREDENTIALS_KEY, JSON.stringify({ [employee.id]: { salt: 3, hash: 'x' } }));
    expect(() => auth.login(email, DEMO_LOGIN_PASSWORD))
      .toThrow('Stored credential is invalid.');
    localStorage.setItem(AUTH_CODES_KEY, JSON.stringify({ [employee.id]: { purpose: 'unknown' } }));
    expect(() => auth.completeWithCode(email, 'reset', 'code', 'NewPassword42', 'NewPassword42'))
      .toThrow('Stored authentication code is invalid.');
  });
});
