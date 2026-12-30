import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { afterEach, beforeEach, vi } from 'vitest';
import { App } from '../../app';
import { AuthService, DEMO_LOGIN_PASSWORD } from '../../auth/auth.service';
import { MASTER_DATA_REPOSITORY } from '../../data/master-data.store';
import { setupAppTest } from '../../testing/app-test-setup';
import { ProfileService } from './profile.service';
import { SettingsService } from './settings.service';

describe('Profile settings', () => {
  setupAppTest();
  const photoKey = 'crest.profile-photo.employee-0001';
  const otherPhotoKey = 'crest.profile-photo.employee-0002';

  beforeEach(() => {
    localStorage.removeItem(photoKey);
    localStorage.removeItem(otherPhotoKey);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.removeItem(photoKey);
    localStorage.removeItem(otherPhotoKey);
  });

  async function openProfile() {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/settings');
    await fixture.whenStable();
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const profile = root.querySelector<HTMLElement>('app-profile-settings')!;
    const type = (id: string, value: string) => {
      const input = profile.querySelector<HTMLInputElement>(`#${id}`)!;
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
    };
    const save = async () => {
      profile.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await fixture.whenStable();
      fixture.detectChanges();
    };
    return { fixture, root, profile, type, save };
  }

  function mockImage(result: 'load' | 'error' = 'load') {
    vi.spyOn(globalThis, 'Image').mockImplementation(function () {
      const image = document.createElement('img');
      queueMicrotask(() => image.dispatchEvent(new Event(result)));
      return image;
    });
  }

  it('saves personal details, refreshes sidebar initials, and keeps administrative fields and sign-in working', async () => {
    const { root, profile, type, save } = await openProfile();
    const auth = TestBed.inject(AuthService);
    const previous = auth.employee()!;
    type('profile-full-name', '  Jamie Green  ');
    type('profile-email', 'jamie.green@example.test');
    type('profile-phone', '');
    await save();
    expect(auth.employee()?.fields).toMatchObject({
      fullName: 'Jamie Green', email: 'jamie.green@example.test', phone: '',
      roleId: previous.fields['roleId'], agentNumber: previous.fields['agentNumber'],
      status: previous.fields['status'], createdAt: previous.fields['createdAt'],
    });
    expect(root.querySelector('app-sidebar-user strong')?.textContent).toBe('Jamie Green');
    expect(root.querySelector('app-sidebar-user app-user-avatar')?.textContent?.trim()).toBe('JG');
    expect(profile.textContent).toContain('Your profile has been updated.');
    auth.logout();
    expect(auth.login('jordan.lee@example.test', DEMO_LOGIN_PASSWORD)).toBe(false);
    expect(auth.login('jamie.green@example.test', DEMO_LOGIN_PASSWORD)).toBe(true);
  });

  it('cancels drafts, focuses invalid fields, and rejects duplicate employee emails', async () => {
    const { fixture, profile, type, save } = await openProfile();
    type('profile-full-name', 'Unsaved name');
    Array.from(profile.querySelectorAll('button')).find((button) => button.textContent?.trim() === 'Cancel')!.click();
    fixture.detectChanges();
    expect(profile.querySelector<HTMLInputElement>('#profile-full-name')?.value).toBe('Jordan Lee');

    type('profile-full-name', '   ');
    await save();
    expect(profile.textContent).toContain('Enter your full name.');
    expect(document.activeElement?.id).toBe('profile-full-name');
    expect(profile.querySelector('#profile-full-name')?.getAttribute('aria-invalid')).toBe('true');
    type('profile-full-name', 'Jordan Lee');
    type('profile-email', 'not-an-email');
    await save();
    expect(profile.textContent).toContain('Enter a valid email address.');
    type('profile-email', 'MORGAN.PATEL@example.test');
    await save();
    expect(profile.querySelector('[role="alert"]')?.textContent).toContain('already used');
    expect(TestBed.inject(AuthService).employee()?.fields['email']).toBe('jordan.lee@example.test');
  });

  it('lets an employee without employee-workspace permissions edit only their own personal details', async () => {
    const auth = TestBed.inject(AuthService);
    auth.login('morgan.patel@example.test', DEMO_LOGIN_PASSWORD);
    const { type, save } = await openProfile();
    const repository = TestBed.inject(MASTER_DATA_REPOSITORY);
    const employee = auth.employee()!;
    const role = repository.list('roles').find((record) => record.id === employee.fields['roleId'])!;
    repository.update('roles', role.id, { ...role.fields, permissions: '' });
    expect(auth.hasPermission('employees', 'Update')).toBe(false);
    type('profile-phone', '555-0123');
    await save();
    expect(auth.employee()?.fields['phone']).toBe('555-0123');
    expect(repository.list('employees')[0].fields['phone']).toBe('(609) 555-0142');
  });

  it('surfaces persistence failures without claiming profile changes were saved', async () => {
    const { profile, type, save } = await openProfile();
    vi.spyOn(TestBed.inject(MASTER_DATA_REPOSITORY), 'update').mockImplementation(() => {
      throw new Error('Profile storage is unavailable.');
    });
    type('profile-full-name', 'Unsaved name');
    await save();
    expect(profile.querySelector('[role="alert"]')?.textContent).toContain('Profile storage is unavailable.');
    expect(profile.textContent).not.toContain('Your profile has been updated.');
    expect(TestBed.inject(AuthService).employee()?.fields['fullName']).toBe('Jordan Lee');
  });

  it('persists and replaces photos per account, updates both sidebar sizes, and restores initials after removal', async () => {
    mockImage();
    const { fixture, root } = await openProfile();
    const profile = TestBed.inject(ProfileService);
    const photo = new File(['first'], 'first.png', { type: 'image/png' });
    await profile.uploadPhoto(photo);
    fixture.detectChanges();
    const source = localStorage.getItem(photoKey);
    expect(root.querySelector('app-sidebar-user img')?.getAttribute('src')).toBe(source);
    expect(root.querySelector('app-profile-settings img')?.getAttribute('src')).toBe(source);
    expect(TestBed.runInInjectionContext(() => new ProfileService()).photo()).toBe(source);
    TestBed.inject(SettingsService).update({ sidebarCollapsed: true });
    fixture.detectChanges();
    expect(root.querySelector('app-sidebar-user img')?.getAttribute('src')).toBe(source);

    await profile.uploadPhoto(new File([new Uint8Array(1024 * 1024)], 'new.webp', { type: 'image/webp' }));
    expect(profile.photo()).not.toBe(source);
    TestBed.inject(SettingsService).reset();
    expect(profile.photo()).not.toBeNull();
    const auth = TestBed.inject(AuthService);
    auth.login('morgan.patel@example.test', DEMO_LOGIN_PASSWORD);
    expect(profile.photo()).toBeNull();
    auth.login('jordan.lee@example.test', DEMO_LOGIN_PASSWORD);
    expect(profile.photo()).not.toBeNull();
    root.querySelector<HTMLButtonElement>('app-profile-settings button')?.focus();
    Array.from(root.querySelectorAll<HTMLButtonElement>('app-profile-settings button'))
      .find((button) => button.textContent?.trim() === 'Remove photo')!.click();
    fixture.detectChanges();
    expect(localStorage.getItem(photoKey)).toBeNull();
    expect(root.querySelector('app-sidebar-user img')).toBeNull();
    expect(root.querySelector('app-sidebar-user app-user-avatar')?.textContent?.trim()).toBe('JL');
  });

  it('rejects unsupported, empty, oversized, and corrupt images without overwriting an existing photo', async () => {
    localStorage.setItem(photoKey, 'previous-photo');
    const profile = TestBed.inject(ProfileService);
    await expect(profile.uploadPhoto(new File(['svg'], 'photo.svg', { type: 'image/svg+xml' }))).rejects.toThrow('JPG, PNG, or WebP');
    await expect(profile.uploadPhoto(new File([], 'empty.png', { type: 'image/png' }))).rejects.toThrow('not empty');
    await expect(profile.uploadPhoto(new File([new Uint8Array(1024 * 1024 + 1)], 'big.png', { type: 'image/png' }))).rejects.toThrow('1 MB');
    mockImage('error');
    await expect(profile.uploadPhoto(new File(['invalid'], 'bad.png', { type: 'image/png' }))).rejects.toThrow('could not be opened');
    expect(profile.photo()).toBe('previous-photo');
  });

  it('reports upload storage errors and preserves the previous photo', async () => {
    mockImage();
    localStorage.setItem(photoKey, 'previous-photo');
    const { fixture, profile } = await openProfile();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Full', 'QuotaExceededError');
    });
    const input = profile.querySelector<HTMLInputElement>('input[type="file"]')!;
    Object.defineProperty(input, 'files', {
      value: [new File(['photo'], 'photo.png', { type: 'image/png' })],
    });
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(profile.querySelector('[role="alert"]')?.textContent).toContain('Browser storage is full');
    });
    expect(TestBed.inject(ProfileService).photo()).toBe('previous-photo');
  });
});
