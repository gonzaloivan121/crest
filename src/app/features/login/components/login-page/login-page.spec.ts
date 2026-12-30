import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { provideIcons } from '@ng-icons/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appIcons } from '../../../../app.icons';
import {
  AuthService,
  DEMO_LOGIN_PASSWORD,
} from '../../../../core/services/auth-service/auth.service';
import { LoginPage } from './login-page';

describe('LoginPage', () => {
  const login = vi.fn();
  let route: { snapshot: { queryParamMap: ReturnType<typeof convertToParamMap> } };

  beforeEach(() => {
    login.mockReset();
    route = { snapshot: { queryParamMap: convertToParamMap({ returnUrl: '/map' }) } };
    TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [
        provideRouter([]),
        provideIcons(appIcons),
        { provide: ActivatedRoute, useValue: route },
        { provide: AuthService, useValue: { login } },
      ],
    });
  });

  it('signs in and navigates to a local return URL', async () => {
    login.mockReturnValue(true);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    (fixture.nativeElement as HTMLElement)
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();

    expect(login).toHaveBeenCalledWith('jordan.lee@example.test', DEMO_LOGIN_PASSWORD);
    expect(navigate).toHaveBeenCalledWith('/map');
  });

  it('does not navigate on failed sign-in and displays the error', async () => {
    login.mockReturnValue(false);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    element
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(navigate).not.toHaveBeenCalled();
    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'Email or password is incorrect',
    );
  });

  it('uses the home page rather than an external return URL', async () => {
    route.snapshot.queryParamMap = convertToParamMap({ returnUrl: '//example.test' });
    login.mockReturnValue(true);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    (fixture.nativeElement as HTMLElement)
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();

    expect(navigate).toHaveBeenCalledWith('/');
  });

  it('opens and cancels account recovery', () => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const button = Array.from(element.querySelectorAll('button')).find((item) =>
      item.textContent?.includes('Forgot password?'),
    )!;
    button.click();
    fixture.detectChanges();
    expect(element.textContent).toContain('Reset your password');
    const back = Array.from(element.querySelectorAll('button')).find((item) =>
      item.textContent?.includes('Back to sign in'),
    )!;
    back.click();
    fixture.detectChanges();
    expect(element.querySelector('#login-email')).not.toBeNull();
  });
});
