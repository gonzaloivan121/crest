import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { App } from '../app';
import { AUTH_SESSION_KEY, DEMO_LOGIN_PASSWORD } from './auth.service';
import { setupAppTest } from '../testing/app-test-setup';

describe('authGuard integration', () => {
  setupAppTest();

  it('guards workspace routes and enforces a logged-in employee role', async () => {
    sessionStorage.removeItem(AUTH_SESSION_KEY);
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/workspace/packages');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(router.url).toContain('/login?returnUrl=%2Fworkspace%2Fpackages');
    expect(document.title).toBe('Employee sign in | CREST');
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('#login-title')?.textContent).toContain('Employee sign in');

    const email = compiled.querySelector<HTMLInputElement>('#login-email');
    const password = compiled.querySelector<HTMLInputElement>('#login-password');
    if (!email || !password) {
      throw new Error('Login controls are missing.');
    }
    email.value = 'morgan.patel@example.test';
    email.dispatchEvent(new Event('input', { bubbles: true }));
    password.value = 'incorrect-password';
    password.dispatchEvent(new Event('input', { bubbles: true }));
    compiled.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    fixture.detectChanges();
    expect(compiled.querySelector('[role="alert"]')?.textContent)
      .toContain('Email or password is incorrect');

    password.value = DEMO_LOGIN_PASSWORD;
    password.dispatchEvent(new Event('input', { bubbles: true }));
    compiled.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(router.url).toBe('/workspace/packages');
    expect(document.title).toBe('Packages | CREST');
    expect(compiled.querySelector('h1')?.textContent).toContain('Packages');
    expect(compiled.querySelector('button')?.textContent).not.toContain('Add Package');
    expect(compiled.querySelector('#record-package-0001 button')).toBeNull();
    expect(
      compiled.querySelector('#record-package-0001 td:nth-child(3) app-reference-link'),
    ).toBeNull();
    expect(compiled.querySelector('#main-navigation a[href="/workspace/packages"]')).not.toBeNull();
    expect(compiled.querySelector('#main-navigation a[href="/workspace/employees"]')).toBeNull();

    await router.navigateByUrl('/workspace/employees');
    fixture.detectChanges();
    expect(compiled.querySelector('[role="alert"]')?.textContent)
      .toContain('You do not have Read permission for Employees.');
    expect(compiled.querySelector('table')).toBeNull();

    Array.from(compiled.querySelectorAll('button')).find(
      (button) => button.textContent?.includes('Sign out'),
    )?.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(router.url).toBe('/login');
    expect(compiled.querySelector('#login-title')).not.toBeNull();
  });
});
