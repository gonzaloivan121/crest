import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../../../core/services/auth-service/auth.service';
import { MASTER_DATA_REPOSITORY } from '../../../../core/services/master-data-store/master-data.store';
import { MasterDataRecord } from '../../../../domain/master-data';
import { ProfileService } from './profile.service';

describe('ProfileService', () => {
  const key = 'crest.profile-photo.profile-test-employee';
  const employee = signal<MasterDataRecord | null>(null);
  const list = vi.fn();
  const update = vi.fn();

  beforeEach(() => {
    localStorage.removeItem(key);
    employee.set({
      id: 'profile-test-employee',
      fields: { fullName: 'Alex Smith', email: 'alex@example.com', roleId: 'manager' },
    });
    list
      .mockReset()
      .mockReturnValue([{ id: 'another-employee', fields: { email: 'other@example.com' } }]);
    update.mockReset();
    TestBed.configureTestingModule({
      providers: [
        ProfileService,
        { provide: AuthService, useValue: { employee } },
        { provide: MASTER_DATA_REPOSITORY, useValue: { list, update } },
      ],
    });
  });

  afterEach(() => localStorage.removeItem(key));

  it('trims profile details and preserves unrelated employee fields', () => {
    const service = TestBed.inject(ProfileService);
    service.updateDetails({
      fullName: ' Alex Jones ',
      email: ' alex@example.com ',
      phone: ' 123 ',
    });

    expect(update).toHaveBeenCalledWith('employees', 'profile-test-employee', {
      fullName: 'Alex Jones',
      email: 'alex@example.com',
      phone: '123',
      roleId: 'manager',
    });
  });

  it('rejects missing and duplicate details without updating the repository', () => {
    const service = TestBed.inject(ProfileService);
    expect(() =>
      service.updateDetails({ fullName: ' ', email: 'alex@example.com', phone: '' }),
    ).toThrow('Full name and email are required.');
    expect(() =>
      service.updateDetails({ fullName: 'Alex', email: ' OTHER@example.com ', phone: '' }),
    ).toThrow('This email is already used by another employee.');
    expect(update).not.toHaveBeenCalled();
  });

  it('rejects unsupported photos and updates its photo signal when removing one', async () => {
    localStorage.setItem(key, 'data:image/png;base64,photo');
    const service = TestBed.inject(ProfileService);
    expect(service.photo()).toBe('data:image/png;base64,photo');
    await expect(
      service.uploadPhoto(new File(['text'], 'photo.txt', { type: 'text/plain' })),
    ).rejects.toThrow('Choose a JPG, PNG, or WebP image.');
    service.removePhoto();
    expect(service.photo()).toBeNull();
    expect(localStorage.getItem(key)).toBeNull();
  });

  it('requires an authenticated employee before modifying a profile', () => {
    const service = TestBed.inject(ProfileService);
    employee.set(null);
    expect(() => service.removePhoto()).toThrow('Sign in before updating your profile.');
    expect(() =>
      service.updateDetails({ fullName: 'Alex', email: 'alex@example.com', phone: '' }),
    ).toThrow('Sign in before updating your profile.');
  });
});
