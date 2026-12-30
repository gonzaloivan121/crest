import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { convertToParamMap, ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { signal } from '@angular/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../../../core/services/auth-service/auth.service';
import { MASTER_DATA_REPOSITORY } from '../../../../core/services/master-data-store/master-data.store';
import { mockMasterData } from '../../../../data/mock-master-data';
import { RecordExporter } from '../../../../shared/services/record-exporter/record-export';
import {
  defaultSettings,
  SettingsService,
} from '../../../settings/services/settings-service/settings.service';
import { MasterDataPage } from './master-data-page';

describe('MasterDataPage', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [MasterDataPage],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of(convertToParamMap({ entity: 'locations' })),
            snapshot: { paramMap: convertToParamMap({ entity: 'locations' }) },
          },
        },
        {
          provide: MASTER_DATA_REPOSITORY,
          useValue: {
            list: (kind: keyof typeof mockMasterData) => mockMasterData[kind],
            snapshot: () => mockMasterData,
          },
        },
        {
          provide: AuthService,
          useValue: { hasPermission: vi.fn(() => true), employee: signal(null) },
        },
        {
          provide: SettingsService,
          useValue: { settings: signal(defaultSettings), update: vi.fn() },
        },
        { provide: RecordExporter, useValue: { export: vi.fn() } },
        { provide: DOCUMENT, useValue: document },
      ],
    }).overrideComponent(MasterDataPage, {
      set: {
        imports: [],
        template: '<p>{{ definition()?.label }}|{{ records().length }}</p>',
      },
    });
  });

  it('resolves the route entity and its repository records', () => {
    const fixture = TestBed.createComponent(MasterDataPage);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      `Locations|${mockMasterData.locations.length}`,
    );
  });
});
