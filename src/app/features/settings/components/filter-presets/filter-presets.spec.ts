import { Component, input, output, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../../../core/services/auth-service/auth.service';
import { MASTER_DATA_REPOSITORY } from '../../../../core/services/master-data-store/master-data.store';
import { mockMasterData } from '../../../../data/mock-master-data';
import { EntityColumnFilter, EntityColumnFilterDefinition } from '../../../../domain/master-data';
import { ColumnFilter } from '../../../../shared/components/column-filter/column-filter';
import { DeleteConfirmation } from '../../../../shared/components/delete-confirmation/delete-confirmation';
import {
  FilterPreset,
  FilterPresetsService,
} from '../../services/filter-presets-service/filter-presets.service';
import { defaultSettings, SettingsService } from '../../services/settings-service/settings.service';
import { FilterPresets } from './filter-presets';

@Component({
  selector: 'app-column-filter',
  template:
    '<button (click)="filterChange.emit(null)">{{ definition().key }} {{ filter()?.type }}</button>',
})
class ColumnFilterStub {
  readonly definition = input.required<EntityColumnFilterDefinition>();
  readonly filter = input<EntityColumnFilter | null>(null);
  readonly filterChange = output<EntityColumnFilter | null>();
}

@Component({
  selector: 'app-delete-confirmation',
  template: `
    <p>{{ title() }}: {{ recordName() }}</p>
    <button type="button" (click)="confirm.emit()">{{ confirmLabel() }}</button>
    <button type="button" (click)="cancel.emit()">Cancel deletion</button>
  `,
})
class DeleteConfirmationStub {
  readonly title = input('');
  readonly recordName = input.required<string>();
  readonly confirmLabel = input('');
  readonly confirm = output<void>();
  readonly cancel = output<void>();
}

describe('FilterPresets', () => {
  const preset: FilterPreset = {
    id: 'preset-1',
    kind: 'locations',
    name: 'My rooms',
    query: '',
    filters: {},
    favorite: false,
  };
  const save = vi.fn();
  const remove = vi.fn();

  beforeEach(() => {
    save.mockClear();
    remove.mockClear();
    TestBed.configureTestingModule({
      imports: [FilterPresets],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: { hasPermission: (kind: string) => kind === 'locations' },
        },
        { provide: MASTER_DATA_REPOSITORY, useValue: { snapshot: () => mockMasterData } },
        { provide: SettingsService, useValue: { settings: signal(defaultSettings) } },
        {
          provide: FilterPresetsService,
          useValue: {
            presets: signal([preset, { ...preset, id: 'hidden', name: 'Private', kind: 'plants' }]),
            save,
            remove,
          },
        },
      ],
    }).overrideComponent(FilterPresets, {
      remove: { imports: [ColumnFilter, DeleteConfirmation] },
      add: { imports: [ColumnFilterStub, DeleteConfirmationStub] },
    });
  });

  it('filters inaccessible presets and toggles a favorite', () => {
    const fixture = TestBed.createComponent(FilterPresets);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('My rooms');
    expect(element.textContent).not.toContain('Private');
    element.querySelector<HTMLButtonElement>('button[aria-label="Favorite My rooms"]')!.click();

    expect(save).toHaveBeenCalledWith({ ...preset, favorite: true });
  });

  it('creates a preset from the editor', () => {
    const fixture = TestBed.createComponent(FilterPresets);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    element
      .querySelector<HTMLButtonElement>('button[aria-controls="filter-preset-editor"]')!
      .click();
    fixture.detectChanges();
    const name = element.querySelector<HTMLInputElement>('#filter-preset-name')!;
    name.value = 'New preset';
    name.dispatchEvent(new Event('input'));
    element
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(save).toHaveBeenCalledWith({
      kind: 'locations',
      name: 'New preset',
      query: '',
      filters: {},
      favorite: false,
    });
    expect(element.querySelector('#filter-preset-editor')?.hasAttribute('inert')).toBe(true);
  });

  it('removes a preset only after confirmation', () => {
    const fixture = TestBed.createComponent(FilterPresets);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    element.querySelector<HTMLButtonElement>('button[aria-label="Delete My rooms"]')!.click();
    fixture.detectChanges();
    expect(remove).not.toHaveBeenCalled();
    expect(element.querySelector('app-delete-confirmation')?.textContent).toContain('My rooms');
    element.querySelectorAll<HTMLButtonElement>('app-delete-confirmation button')[1].click();
    fixture.detectChanges();
    expect(remove).not.toHaveBeenCalled();
    element.querySelector<HTMLButtonElement>('button[aria-label="Delete My rooms"]')!.click();
    fixture.detectChanges();
    element.querySelector<HTMLButtonElement>('app-delete-confirmation button')!.click();

    expect(remove).toHaveBeenCalledWith('preset-1');
  });
});
