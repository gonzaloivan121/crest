import { TestBed } from '@angular/core/testing';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { provideIcons } from '@ng-icons/core';
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest';
import { App } from '../app';
import { appIcons } from '../app.icons';
import { routes } from '../app.routes';
import { AUTH_SESSION_KEY } from '../auth/auth.service';

export function setupAppTest(): void {
  const showModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal');
  const close = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close');

  beforeAll(() => {
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true,
      value(this: HTMLDialogElement) { this.open = true; },
    });
    Object.defineProperty(HTMLDialogElement.prototype, 'close', {
      configurable: true,
      value(this: HTMLDialogElement) { this.open = false; },
    });
  });

  afterAll(() => {
    if (showModal) {
      Object.defineProperty(HTMLDialogElement.prototype, 'showModal', showModal);
    } else {
      Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
    }
    if (close) {
      Object.defineProperty(HTMLDialogElement.prototype, 'close', close);
    } else {
      Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
    }
  });

  beforeEach(async () => {
    localStorage.removeItem('crest.credentials');
    localStorage.removeItem('crest.auth-codes');
    localStorage.removeItem('crest.settings.employee-0001');
    localStorage.removeItem('crest.settings.employee-0002');
    localStorage.removeItem('crest.filter-presets.employee-0001');
    localStorage.removeItem('crest.filter-presets.employee-0002');
    sessionStorage.setItem(AUTH_SESSION_KEY, 'employee-0001');
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes, withInMemoryScrolling()), provideIcons(appIcons)],
    }).compileComponents();
  });

  afterEach(() => {
    localStorage.removeItem('crest.credentials');
    localStorage.removeItem('crest.auth-codes');
    sessionStorage.removeItem(AUTH_SESSION_KEY);
    localStorage.removeItem('crest.settings.employee-0001');
    localStorage.removeItem('crest.settings.employee-0002');
    localStorage.removeItem('crest.filter-presets.employee-0001');
    localStorage.removeItem('crest.filter-presets.employee-0002');
    TestBed.resetTestingModule();
  });
}
