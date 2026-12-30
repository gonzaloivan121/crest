import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../core/services/auth-service/auth.service';
import {
  defaultSettings,
  SettingsService,
} from '../../features/settings/services/settings-service/settings.service';
import { AppLayout } from './app-layout';

describe('AppLayout', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AppLayout],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { isAuthenticated: () => true, logout: vi.fn() } },
        {
          provide: SettingsService,
          useValue: { settings: signal(defaultSettings), update: vi.fn() },
        },
      ],
    }).overrideComponent(AppLayout, {
      set: {
        imports: [],
        template:
          '<button type="button" [attr.aria-expanded]="sidebarOpen()" (click)="toggleSidebar()">Toggle</button>',
      },
    });
  });

  it('toggles the responsive sidebar state', () => {
    const fixture = TestBed.createComponent(AppLayout);
    fixture.detectChanges();
    const button = (fixture.nativeElement as HTMLElement).querySelector('button')!;
    expect(button.getAttribute('aria-expanded')).toBe('false');
    button.click();
    fixture.detectChanges();
    expect(button.getAttribute('aria-expanded')).toBe('true');
  });
});
