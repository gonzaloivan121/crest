import { Component, input, output, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { provideIcons } from '@ng-icons/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appIcons } from '../../../../app.icons';
import { AuthService } from '../../../../core/services/auth-service/auth.service';
import { EntityColumn } from '../../../../domain/master-data';
import {
  ColumnPreference,
  defaultSettings,
  SettingsService,
} from '../../services/settings-service/settings.service';
import { ColumnSettings } from '../column-settings/column-settings';
import { FilterPresets } from '../filter-presets/filter-presets';
import { ProfileSettings } from '../profile-settings/profile-settings';
import { SettingsPage } from './settings-page';

@Component({
  selector: 'app-column-settings',
  template:
    '<button (click)="columnsChange.emit(preferences() ?? [])">{{ columns().length }} columns</button>',
})
class ColumnSettingsStub {
  readonly columns = input.required<readonly EntityColumn[]>();
  readonly preferences = input<readonly ColumnPreference[]>();
  readonly columnsChange = output<readonly ColumnPreference[]>();
}

@Component({ selector: 'app-filter-presets', template: '' })
class FilterPresetsStub {}

@Component({ selector: 'app-profile-settings', template: '' })
class ProfileSettingsStub {}

describe('SettingsPage', () => {
  const update = vi.fn();
  const reset = vi.fn();
  let allowed: Set<string>;
  let settings = signal(defaultSettings);

  beforeEach(() => {
    update.mockClear();
    reset.mockClear();
    allowed = new Set(['locations']);
    settings = signal(defaultSettings);
    TestBed.configureTestingModule({
      imports: [SettingsPage],
      providers: [
        provideRouter([]),
        provideIcons(appIcons),
        { provide: AuthService, useValue: { hasPermission: (kind: string) => allowed.has(kind) } },
        {
          provide: SettingsService,
          useValue: { settings, update, reset },
        },
      ],
    }).overrideComponent(SettingsPage, {
      remove: { imports: [ColumnSettings, FilterPresets, ProfileSettings] },
      add: { imports: [ColumnSettingsStub, FilterPresetsStub, ProfileSettingsStub] },
    });
  });

  it('updates preferences through the page controls', () => {
    const fixture = TestBed.createComponent(SettingsPage);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const pageSize = element.querySelector<HTMLSelectElement>('#default-rows-per-page')!;
    pageSize.value = '50';
    pageSize.dispatchEvent(new Event('change'));
    const compactRows = element.querySelector<HTMLInputElement>(
      'input[aria-label="Compact table rows"]',
    )!;
    compactRows.click();

    expect(update).toHaveBeenCalledWith({ pageSize: 50 });
    expect(update).toHaveBeenCalledWith({ compactRows: true });
  });

  it('saves column changes for the permitted workspace', () => {
    const columns = [{ key: 'locationName', visible: true }];
    settings.set({ ...defaultSettings, columns: { locations: columns } });
    const fixture = TestBed.createComponent(SettingsPage);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    element.querySelector<HTMLButtonElement>('app-column-settings button')!.click();

    expect(update).toHaveBeenCalledWith({ columns: { locations: columns } });
  });

  it('shows an unavailable state if no workspace is readable', () => {
    allowed.clear();
    const fixture = TestBed.createComponent(SettingsPage);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'No workspaces are available for your role.',
    );
    expect(fixture.debugElement.query(By.directive(ColumnSettingsStub))).toBeNull();
  });
});
