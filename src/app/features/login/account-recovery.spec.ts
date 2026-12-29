import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { App } from '../../app';
import { AUTH_SESSION_KEY, DEMO_LOGIN_PASSWORD } from '../../auth/auth.service';
import { setupAppTest } from '../../testing/app-test-setup';

describe('AccountRecovery integration', () => {
  setupAppTest();

  it('resets a forgotten password and activates accounts with one-time codes', async () => {
    sessionStorage.removeItem(AUTH_SESSION_KEY);
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/login');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    const type = (selector: string, value: string): void => {
      const control = compiled.querySelector<HTMLInputElement>(selector);
      if (!control) throw new Error(`Missing ${selector}`);
      control.value = value;
      control.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
    };
    const click = (label: string): void => {
      Array.from(compiled.querySelectorAll('button'))
        .find((button) => button.textContent?.includes(label))?.click();
      fixture.detectChanges();
    };

    const loginPassword = compiled.querySelector<HTMLInputElement>('#login-password');
    const loginToggle = compiled.querySelector<HTMLButtonElement>('button[aria-controls="login-password"]');
    const loginEye = loginToggle?.querySelector('ng-icon svg')?.outerHTML;
    expect(loginEye).toBeTruthy();
    expect(loginToggle?.textContent?.trim()).toBe('Show password');
    expect(loginToggle?.querySelector('ng-icon')?.getAttribute('aria-hidden')).toBe('true');
    click('Show password');
    expect(loginPassword?.type).toBe('text');
    expect(loginToggle?.getAttribute('aria-pressed')).toBe('true');
    expect(loginToggle?.textContent?.trim()).toBe('Hide password');
    expect(loginToggle?.querySelector('ng-icon svg')?.outerHTML).not.toBe(loginEye);
    click('Hide password');
    expect(loginPassword?.type).toBe('password');
    expect(loginToggle?.querySelector('ng-icon svg')?.outerHTML).toBe(loginEye);

    click('Forgot password?');
    compiled.querySelector<HTMLFormElement>('app-account-recovery form')?.dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();
    type('#recovery-email', 'nobody@example.test');
    click('Get reset code');
    expect(compiled.querySelector('[role="alert"]')?.textContent).toContain('No active employee');

    type('#recovery-email', 'morgan.patel@example.test');
    click('Get reset code');
    click('Request a new code');
    expect(compiled.querySelector('#recovery-code')).toBeNull();
    click('Get reset code');
    const code = compiled.querySelector('[role="status"] code')?.textContent?.trim() ?? '';
    expect(code).toMatch(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/);

    compiled.querySelector<HTMLFormElement>('app-account-recovery form')?.dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();
    type('#recovery-code', 'WRONG-CODE');
    const newPassword = compiled.querySelector<HTMLInputElement>('#recovery-password');
    const recoveryToggle = compiled.querySelector<HTMLButtonElement>('button[aria-controls="recovery-password"]');
    const recoveryEye = recoveryToggle?.querySelector('ng-icon svg')?.outerHTML;
    expect(recoveryEye).toBeTruthy();
    expect(recoveryToggle?.querySelector('ng-icon')?.getAttribute('aria-hidden')).toBe('true');
    expect(newPassword?.type).toBe('password');
    click('Show');
    expect(newPassword?.type).toBe('text');
    expect(recoveryToggle?.textContent?.trim()).toBe('Hide password');
    expect(recoveryToggle?.getAttribute('aria-pressed')).toBe('true');
    expect(recoveryToggle?.querySelector('ng-icon svg')?.outerHTML).not.toBe(recoveryEye);
    click('Hide');
    expect(newPassword?.type).toBe('password');
    expect(recoveryToggle?.querySelector('ng-icon svg')?.outerHTML).toBe(recoveryEye);
    type('#recovery-password', 'NewPassword2026');
    type('#recovery-confirmation', 'NewPassword2026');
    click('Set password');
    expect(compiled.querySelector('[role="alert"]')?.textContent).toContain('invalid or has expired');

    type('#recovery-code', code.toLowerCase());
    type('#recovery-confirmation', 'different');
    click('Set password');
    expect(compiled.querySelector('[role="alert"]')?.textContent).toContain('do not match');

    type('#recovery-confirmation', 'NewPassword2026');
    click('Set password');
    expect(compiled.querySelector('[role="status"]')?.textContent).toContain('Password updated');

    type('#login-email', 'morgan.patel@example.test');
    type('#login-password', DEMO_LOGIN_PASSWORD);
    click('Sign in');
    expect(compiled.querySelector('[role="alert"]')?.textContent).toContain('incorrect');
    type('#login-password', 'NewPassword2026');
    click('Sign in');
    await fixture.whenStable();
    expect(router.url).toBe('/');

    sessionStorage.removeItem(AUTH_SESSION_KEY);
    await router.navigateByUrl('/login');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    click('Enter your provided log-in key here');
    type('#recovery-email', 'morgan.patel@example.test');
    click('Get log-in key');
    expect(compiled.querySelector('[role="alert"]')?.textContent).toContain('already has a password');

    click('Back to sign in');
    expect(compiled.querySelector('#login-title')).not.toBeNull();
  });

  it('activates an account and returns to sign in with a cleared password field', async () => {
    sessionStorage.removeItem(AUTH_SESSION_KEY);
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/login');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    const type = (selector: string, value: string): void => {
      const control = compiled.querySelector<HTMLInputElement>(selector);
      if (!control) throw new Error(`Missing ${selector}`);
      control.value = value;
      control.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
    };
    const click = (label: string): void => {
      Array.from(compiled.querySelectorAll('button'))
        .find((button) => button.textContent?.includes(label))?.click();
      fixture.detectChanges();
    };

    click('Enter your provided log-in key here');
    type('#recovery-email', 'morgan.patel@example.test');
    click('Get log-in key');
    const code = compiled.querySelector('[role="status"] code')?.textContent?.trim() ?? '';
    type('#recovery-code', code);
    type('#recovery-password', 'NewPassword2026');
    type('#recovery-confirmation', 'NewPassword2026');
    click('Set password');

    expect(compiled.querySelector('[role="status"]')?.textContent).toContain('Password created');
    expect(compiled.querySelector<HTMLInputElement>('#login-password')?.value).toBe('');
    expect(compiled.querySelector('app-account-recovery')).toBeNull();
  });
});
