import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIcons } from '@ng-icons/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appIcons } from '../../app.icons';
import { AuthService } from '../../core/services/auth-service/auth.service';
import { ProfileService } from '../../features/settings/services/profile-service/profile.service';
import { Sidebar } from './sidebar';

describe('Sidebar', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Sidebar],
      providers: [
        provideRouter([]),
        provideIcons(appIcons),
        {
          provide: AuthService,
          useValue: {
            hasPermission: vi.fn((kind: string) => kind === 'packages' || kind === 'tags'),
          },
        },
        { provide: ProfileService, useValue: {} },
      ],
    }).overrideComponent(Sidebar, {
      set: {
        imports: [],
        template:
          '@for (group of masterDataGroups(); track group.id) {<p>{{ group.label }}:{{ group.items.length }}</p>}',
      },
    });
  });

  it('only includes accessible master-data links in the navigation groups', () => {
    const fixture = TestBed.createComponent(Sidebar);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('Inventory:2');
    expect(element.textContent).not.toContain('People & Access');
    expect(element.textContent).not.toContain('Transportation');
  });
});
