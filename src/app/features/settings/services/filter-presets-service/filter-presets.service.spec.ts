import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../../../core/services/auth-service/auth.service';
import { MasterDataRecord } from '../../../../domain/master-data';
import { FilterPresetsService } from './filter-presets.service';

describe('FilterPresetsService', () => {
  const key = 'crest.filter-presets.preset-test-employee';
  const employee = signal<MasterDataRecord | null>({ id: 'preset-test-employee', fields: {} });
  const hasPermission = vi.fn(() => true);
  const draft = {
    kind: 'locations' as const,
    name: '  My rooms  ',
    query: 'flower',
    filters: {},
    favorite: false,
  };

  beforeEach(() => {
    localStorage.removeItem(key);
    employee.set({ id: 'preset-test-employee', fields: {} });
    hasPermission.mockReset().mockReturnValue(true);
    TestBed.configureTestingModule({
      providers: [
        FilterPresetsService,
        { provide: AuthService, useValue: { employee, hasPermission } },
      ],
    });
  });

  afterEach(() => localStorage.removeItem(key));

  it('creates, updates and removes a persisted preset', () => {
    const service = TestBed.inject(FilterPresetsService);
    service.save(draft);
    const created = service.presets()[0];

    expect(created).toMatchObject({ ...draft, name: 'My rooms' });
    expect(created.id).toBeTruthy();
    expect(JSON.parse(localStorage.getItem(key)!)).toEqual([created]);
    service.save({ ...created, favorite: true });
    expect(service.presets()).toEqual([{ ...created, favorite: true }]);
    service.remove(created.id);
    expect(service.presets()).toEqual([]);
  });

  it('rejects operations without permission and leaves saved presets unchanged', () => {
    const service = TestBed.inject(FilterPresetsService);
    service.save(draft);
    const saved = service.presets()[0];
    hasPermission.mockReturnValue(false);

    expect(() => service.save({ ...saved, name: 'Changed' })).toThrow('cannot manage filters');
    expect(() => service.remove(saved.id)).toThrow('Filter preset not found.');
    expect(service.presets()).toEqual([saved]);
  });

  it('surfaces invalid stored preset data', () => {
    localStorage.setItem(
      key,
      JSON.stringify([
        { ...draft, id: 'duplicate' },
        { ...draft, id: 'duplicate' },
      ]),
    );
    const service = TestBed.inject(FilterPresetsService);

    expect(() => service.presets()).toThrow('Stored filter presets are invalid.');
  });
});
