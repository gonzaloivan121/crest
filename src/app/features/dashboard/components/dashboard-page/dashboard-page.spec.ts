import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appIcons } from '../../../../app.icons';
import { AuthService } from '../../../../core/services/auth-service/auth.service';
import { MASTER_DATA_REPOSITORY } from '../../../../core/services/master-data-store/master-data.store';
import { mockMasterData } from '../../../../data/mock-master-data';
import { DashboardPage } from './dashboard-page';

describe('DashboardPage', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [DashboardPage],
      providers: [
        provideRouter([]),
        provideIcons(appIcons),
        {
          provide: MASTER_DATA_REPOSITORY,
          useValue: {
            snapshot: () => mockMasterData,
            list: (kind: keyof typeof mockMasterData) => mockMasterData[kind],
          },
        },
        {
          provide: AuthService,
          useValue: { hasPermission: vi.fn((kind: string) => kind !== 'employees') },
        },
      ],
    });
  });

  it('renders metrics and omits summaries for inaccessible entity types', () => {
    const fixture = TestBed.createComponent(DashboardPage);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('Active packages');
    expect(element.textContent).toContain('Available tags');
    expect(element.textContent).not.toContain('Employees');
    expect(element.querySelectorAll('app-metric-card').length).toBe(3);
  });
});
