import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AuthService } from '../../../../core/services/auth-service/auth.service';
import {
  entityDefinitions,
  getWorkspaceColumns,
  MasterDataRecord,
} from '../../../../domain/master-data';
import { defaultSettings, SettingsService } from './settings.service';

describe('SettingsService', () => {
  const firstKey = 'crest.settings.settings-test-first';
  const secondKey = 'crest.settings.settings-test-second';
  let employee = signal<MasterDataRecord | null>(null);

  beforeEach(() => {
    localStorage.removeItem(firstKey);
    localStorage.removeItem(secondKey);
    employee = signal<MasterDataRecord | null>({ id: 'settings-test-first', fields: {} });
    TestBed.configureTestingModule({
      providers: [SettingsService, { provide: AuthService, useValue: { employee } }],
    });
  });

  afterEach(() => {
    localStorage.removeItem(firstKey);
    localStorage.removeItem(secondKey);
  });

  it('persists settings per employee and resets them', () => {
    const service = TestBed.inject(SettingsService);
    service.update({ pageSize: 50, compactRows: true });

    expect(service.settings().pageSize).toBe(50);
    expect(JSON.parse(localStorage.getItem(firstKey)!)).toMatchObject({
      pageSize: 50,
      compactRows: true,
    });
    employee.set({ id: 'settings-test-second', fields: {} });
    expect(service.settings()).toEqual(defaultSettings);
    service.update({ dateZone: 'utc' });
    employee.set({ id: 'settings-test-first', fields: {} });
    expect(service.settings().pageSize).toBe(50);
    service.reset();
    expect(service.settings()).toEqual(defaultSettings);
    expect(localStorage.getItem(firstKey)).toBeNull();
    expect(localStorage.getItem(secondKey)).not.toBeNull();
  });

  it('rejects invalid column visibility without persisting it', () => {
    const service = TestBed.inject(SettingsService);
    const hidden = getWorkspaceColumns(entityDefinitions.locations).map(({ key }) => ({
      key,
      visible: false,
    }));

    expect(() => service.update({ columns: { locations: hidden } })).toThrow(
      'At least one column must be visible',
    );
    expect(localStorage.getItem(firstKey)).toBeNull();
    expect(service.settings()).toEqual(defaultSettings);
  });

  it('requires an authenticated employee to modify settings', () => {
    const service = TestBed.inject(SettingsService);
    employee.set(null);

    expect(() => service.update({ pageSize: 50 })).toThrow('Sign in before changing settings.');
    expect(() => service.reset()).toThrow('Sign in before resetting settings.');
  });
});
