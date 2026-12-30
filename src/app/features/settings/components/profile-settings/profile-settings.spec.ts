import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appIcons } from '../../../../app.icons';
import { AuthService } from '../../../../core/services/auth-service/auth.service';
import { ProfileService } from '../../services/profile-service/profile.service';
import { ProfileSettings } from './profile-settings';

describe('ProfileSettings', () => {
  const updateDetails = vi.fn();
  const removePhoto = vi.fn();

  beforeEach(() => {
    updateDetails.mockReset();
    removePhoto.mockReset();
    TestBed.configureTestingModule({
      imports: [ProfileSettings],
      providers: [
        provideIcons(appIcons),
        {
          provide: AuthService,
          useValue: {
            employee: signal({
              id: 'employee-1',
              fields: { fullName: 'Alex Smith', email: 'alex@example.com', phone: '123' },
            }),
            roleName: signal('Manager'),
          },
        },
        {
          provide: ProfileService,
          useValue: { photo: signal(null), updateDetails, removePhoto, uploadPhoto: vi.fn() },
        },
      ],
    });
  });

  it('rejects invalid email without saving', async () => {
    const fixture = TestBed.createComponent(ProfileSettings);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const email = element.querySelector<HTMLInputElement>('#profile-email')!;
    email.value = 'invalid-email';
    email.dispatchEvent(new Event('input'));
    email.dispatchEvent(new Event('blur'));
    element
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(updateDetails).not.toHaveBeenCalled();
    expect(element.textContent).toContain('Enter a valid email address.');
    expect(email.getAttribute('aria-invalid')).toBe('true');
  });

  it('saves valid changes and shows a confirmation', async () => {
    const fixture = TestBed.createComponent(ProfileSettings);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const name = element.querySelector<HTMLInputElement>('#profile-full-name')!;
    name.value = 'Alex Jones';
    name.dispatchEvent(new Event('input'));
    element
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(updateDetails).toHaveBeenCalledWith({
      fullName: 'Alex Jones',
      email: 'alex@example.com',
      phone: '123',
    });
    expect(element.textContent).toContain('Your profile has been updated.');
  });

  it('reports a service error without claiming success', async () => {
    updateDetails.mockImplementation(() => {
      throw new Error('Email already in use');
    });
    const fixture = TestBed.createComponent(ProfileSettings);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const name = element.querySelector<HTMLInputElement>('#profile-full-name')!;
    name.value = 'Alex Jones';
    name.dispatchEvent(new Event('input'));
    element
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(updateDetails).toHaveBeenCalledWith({
      fullName: 'Alex Jones',
      email: 'alex@example.com',
      phone: '123',
    });
    expect(element.querySelector('[role="alert"]')?.textContent).toContain('Email already in use');
    expect(element.textContent).not.toContain('Your profile has been updated.');
  });
});
