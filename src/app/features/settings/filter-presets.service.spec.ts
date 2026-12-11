import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthService } from '../../auth/auth.service';
import { FilterPresetsService } from './filter-presets.service';

describe('FilterPresetsService', () => {
  const employee = signal<{ id: string } | null>({ id: 'one' });
  beforeEach(() => {
    localStorage.removeItem('crest.filter-presets.one');
    localStorage.removeItem('crest.filter-presets.two');
    employee.set({ id: 'one' });
    TestBed.configureTestingModule({
      providers: [{ provide: AuthService, useValue: { employee, hasPermission: () => true } }],
    });
  });
  afterEach(() => {
    localStorage.removeItem('crest.filter-presets.one');
    localStorage.removeItem('crest.filter-presets.two');
    TestBed.resetTestingModule();
  });

  it('persists, edits and deletes presets independently for each employee', () => {
    const service = TestBed.inject(FilterPresetsService);
    service.save({ name: ' Scheduled ', kind: 'transports', query: 'hello', filters: {
      status: { type: 'multiSelect', values: ['Scheduled'] },
    }, favorite: false });
    const saved = service.presets()[0];
    expect(saved.name).toBe('Scheduled');
    employee.set({ id: 'two' });
    expect(service.presets()).toEqual([]);
    service.save({ name: 'Other', kind: 'packages', query: '', filters: {}, favorite: false });
    employee.set({ id: 'one' });
    service.save({ ...saved, name: 'Updated', favorite: true });
    expect(service.presets()[0]).toMatchObject({ name: 'Updated', favorite: true, query: 'hello' });
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: AuthService, useValue: { employee, hasPermission: () => true } }] });
    const restored = TestBed.inject(FilterPresetsService);
    expect(restored.presets()[0].filters).toEqual(saved.filters);
    restored.remove(saved.id);
    expect(restored.presets()).toEqual([]);
    employee.set({ id: 'two' });
    expect(restored.presets()[0].name).toBe('Other');
  });

  it('rejects invalid filters and malformed persisted presets', () => {
    const service = TestBed.inject(FilterPresetsService);
    expect(() => service.save({ name: 'bad', kind: 'packages', query: '', filters: {
      nonexistent: { type: 'text', conditions: [] },
    }, favorite: false })).toThrow('Filter preset is invalid.');
    localStorage.setItem('crest.filter-presets.one', '[{"name":"bad"}]');
    employee.set({ id: 'two' });
    employee.set({ id: 'one' });
    expect(() => service.presets()).toThrow('Stored filter presets are invalid.');
  });
});
