import { Component, computed, inject, signal } from '@angular/core';
import { IsActiveMatchOptions, RouterLink, RouterLinkActive } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { AuthService } from '../../../../core/services/auth-service/auth.service';
import {
  EntityKind,
  entityDefinitions,
  entityKinds,
  entityLabels,
  getWorkspaceColumns,
  isEntityKind,
  tablePageSizeOptions,
} from '../../../../domain/master-data';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { ColumnSettings } from '../column-settings/column-settings';
import {
  AppSettings,
  ColumnPreference,
  SettingsService,
} from '../../services/settings-service/settings.service';
import { FilterPresets } from '../filter-presets/filter-presets';
import { ProfileSettings } from '../profile-settings/profile-settings';

@Component({
  imports: [
    PageHeader,
    ColumnSettings,
    FilterPresets,
    ProfileSettings,
    RouterLink,
    RouterLinkActive,
    NgIcon,
  ],
  selector: 'app-settings-page',
  templateUrl: './settings-page.html',
})
export class SettingsPage {
  protected readonly topicLinkMatchOptions: IsActiveMatchOptions = {
    paths: 'exact',
    queryParams: 'ignored',
    matrixParams: 'ignored',
    fragment: 'exact',
  };
  protected readonly settingsService = inject(SettingsService);
  private readonly auth = inject(AuthService);
  protected readonly kinds = computed(() =>
    entityKinds.filter((kind) => this.auth.hasPermission(kind, 'Read')),
  );
  protected readonly selectedKind = signal<EntityKind | null>(null);
  protected readonly currentKind = computed(() => {
    const selected = this.selectedKind();
    return selected && this.kinds().includes(selected) ? selected : (this.kinds()[0] ?? null);
  });
  protected readonly columns = computed(() => {
    const kind = this.currentKind();
    return kind ? getWorkspaceColumns(entityDefinitions[kind]) : [];
  });
  protected readonly entityLabels = entityLabels;
  protected readonly pageSizes = tablePageSizeOptions;
  protected readonly displayOptions = [
    {
      key: 'sidebarCollapsed',
      label: 'Compact desktop sidebar',
      description: 'Make more room for your workspace with icon-only navigation.',
    },
    {
      key: 'filtersOpen',
      label: 'Open table filters by default',
      description: 'Keep filtering tools ready when you open a workspace.',
    },
    {
      key: 'compactRows',
      label: 'Compact table rows',
      description: 'Fit more records on screen with a denser table layout.',
    },
    {
      key: 'stripedRows',
      label: 'Alternate table row shading',
      description: 'Make long tables easier to scan with subtle row stripes.',
    },
    {
      key: 'reduceMotion',
      label: 'Reduce interface animations',
      description: 'Use simpler transitions for a calmer browsing experience.',
    },
  ] as const;

  protected selectKind(event: Event): void {
    if (!(event.target instanceof HTMLSelectElement)) return;
    const value = event.target.value;
    if (isEntityKind(value) && this.kinds().includes(value)) this.selectedKind.set(value);
  }

  protected selectPageSize(event: Event): void {
    if (!(event.target instanceof HTMLSelectElement)) return;
    const value = event.target.value;
    const size = tablePageSizeOptions.find((option) => String(option) === value);
    if (size !== undefined) this.settingsService.update({ pageSize: size });
  }

  protected setDateZone(event: Event): void {
    if (!(event.target instanceof HTMLSelectElement)) return;
    const value = event.target.value;
    if (value === 'local' || value === 'utc') this.settingsService.update({ dateZone: value });
  }

  protected setDateFormat(event: Event): void {
    if (!(event.target instanceof HTMLSelectElement)) return;
    const value = event.target.value;
    if (value === 'medium' || value === 'short') this.settingsService.update({ dateFormat: value });
  }

  protected setBoolean(
    key: 'sidebarCollapsed' | 'filtersOpen' | 'compactRows' | 'stripedRows' | 'reduceMotion',
    event: Event,
  ): void {
    if (!(event.target instanceof HTMLInputElement)) return;
    this.settingsService.update({ [key]: event.target.checked } satisfies Partial<AppSettings>);
  }

  protected setColumns(columns: readonly ColumnPreference[]): void {
    const kind = this.currentKind();
    if (!kind) return;
    this.settingsService.update({
      columns: { ...this.settingsService.settings().columns, [kind]: columns },
    });
  }
}
