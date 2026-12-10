import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthService } from '../../auth/auth.service';
import { defaultSettings, resolveColumns, SettingsService } from './settings.service';

describe('SettingsService', () => {
  const employee = signal<{ id: string } | null>({ id: 'one' });

  beforeEach(() => {
    localStorage.removeItem('crest.settings.one');
    localStorage.removeItem('crest.settings.two');
    employee.set({ id: 'one' });
    TestBed.configureTestingModule({ providers: [{ provide: AuthService, useValue: { employee } }] });
  });

  afterEach(() => {
    localStorage.removeItem('crest.settings.one');
    localStorage.removeItem('crest.settings.two');
    TestBed.resetTestingModule();
  });

  it('persists and isolates preferences by employee and resets only the current account', () => {
    const settings = TestBed.inject(SettingsService);
    settings.update({ pageSize: 20, compactRows: true });
    employee.set({ id: 'two' });
    expect(settings.settings()).toEqual(defaultSettings);
    settings.update({ pageSize: 5 });
    employee.set({ id: 'one' });
    expect(settings.settings()).toMatchObject({ pageSize: 20, compactRows: true });
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: AuthService, useValue: { employee } }] });
    const restored = TestBed.inject(SettingsService);
    expect(restored.settings()).toMatchObject({ pageSize: 20, compactRows: true });
    restored.reset();
    expect(restored.settings()).toEqual(defaultSettings);
    employee.set({ id: 'two' });
    expect(restored.settings().pageSize).toBe(5);
  });

  it('rejects stored settings without a striping preference', () => {
    const incompleteSettings: Record<string, unknown> = { ...defaultSettings };
    delete incompleteSettings['stripedRows'];
    localStorage.setItem('crest.settings.one', JSON.stringify(incompleteSettings));

    expect(() => TestBed.inject(SettingsService).settings()).toThrow('Stored application settings are invalid.');
  });

  it('retains configured order while adding new and removing obsolete columns', () => {
    expect(resolveColumns([{ key: 'a', label: 'A' }, { key: 'b', label: 'B' }], [
      { key: 'b', visible: false },
      { key: 'old', visible: true },
      { key: 'b', visible: true },
    ])).toEqual([{ key: 'b', visible: false }, { key: 'a', visible: true }]);
  });

  it('rejects invalid stored settings rather than silently replacing them', () => {
    localStorage.setItem('crest.settings.one', '{"pageSize":999}');
    expect(() => TestBed.inject(SettingsService).settings()).toThrow('Stored application settings are invalid.');
  });

  it('rejects malformed saved column preferences', () => {
    localStorage.setItem(
      'crest.settings.one',
      JSON.stringify({ ...defaultSettings, columns: { categories: [{}] } }),
    );
    expect(() => TestBed.inject(SettingsService).settings()).toThrow('Stored column settings are invalid.');
  });

  it('rejects attempts to hide every column', () => {
    const settings = TestBed.inject(SettingsService);
    expect(() => settings.update({
      columns: {
        categories: [
          { key: 'categoryName', visible: false },
          { key: 'description', visible: false },
          { key: 'status', visible: false },
          { key: 'createdAt', visible: false },
          { key: 'updatedAt', visible: false },
        ],
      },
    })).toThrow('At least one column must be visible for categories.');
    expect(localStorage.getItem('crest.settings.one')).toBeNull();
  });
});
