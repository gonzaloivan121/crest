import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { App } from '../../app';
import { setupAppTest } from '../../testing/app-test-setup';

describe('SettingsPage integration', () => {
  setupAppTest();

  it('applies saved table and display preferences', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/settings');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(document.title).toBe('Settings | CREST');
    const selects = compiled.querySelectorAll<HTMLSelectElement>('app-settings-page select');
    selects[0].value = '5';
    selects[0].dispatchEvent(new Event('change', { bubbles: true }));
    selects[1].value = 'short';
    selects[1].dispatchEvent(new Event('change', { bubbles: true }));
    selects[2].value = 'utc';
    selects[2].dispatchEvent(new Event('change', { bubbles: true }));
    const checkboxes = compiled.querySelectorAll<HTMLInputElement>(
      'app-settings-page section[aria-labelledby="general-settings-title"] input[type="checkbox"]',
    );
    checkboxes[1].click();
    checkboxes[2].click();
    checkboxes[3].click();
    checkboxes[4].click();
    fixture.detectChanges();

    selects[3].value = 'packages';
    selects[3].dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    const columnEditor = compiled.querySelector('app-column-settings');
    columnEditor?.querySelector<HTMLInputElement>('li:first-child input')?.click();
    fixture.detectChanges();
    const moveItem = columnEditor?.querySelector<HTMLButtonElement>('button[aria-label="Move Item up"]');
    moveItem?.focus();
    moveItem?.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.activeElement).toBe(moveItem);

    await router.navigateByUrl('/workspace/packages');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(compiled.querySelector<HTMLSelectElement>('select[aria-label="Rows per page"]')?.value).toBe('5');
    expect(compiled.querySelectorAll('tbody tr[id^="record-"]')).toHaveLength(5);
    expect(
      compiled.querySelector('app-workspace-table button[aria-controls="workspace-filters-panel"]')?.getAttribute('aria-expanded'),
    ).toBe('true');
    const headers = Array.from(compiled.querySelectorAll('thead th button span:first-child'))
      .map((element) => element.textContent?.trim());
    expect(headers[0]).toBe('Item');
    expect(headers).not.toContain('Package');
    expect(compiled.querySelector('#record-package-0001 button[aria-label="Delete PKG-2026-0042"]')).not.toBeNull();
    expect(compiled.querySelector('tbody tr td')?.classList.contains('py-2')).toBe(true);
    expect(compiled.querySelector('tbody tr')?.classList.contains('odd:bg-[#fdfefd]')).toBe(false);
    expect(compiled.querySelector('tbody tr td:last-child')?.classList.contains('py-2')).toBe(true);
    expect(compiled.querySelector('tbody tr time[datetime]')?.textContent?.trim()).toBe(
      `${new Intl.DateTimeFormat(undefined, { dateStyle: 'short', timeStyle: 'short', timeZone: 'UTC' }).format(new Date('2024-01-01T00:00:00.000Z'))} UTC`,
    );
    expect(compiled.querySelector('app-layout > div')?.className).toContain('**:duration-0!');

    await router.navigateByUrl('/settings');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    Array.from(compiled.querySelectorAll('button'))
      .find((button) => button.textContent?.trim() === 'Reset all settings')?.click();
    fixture.detectChanges();
    expect(localStorage.getItem('crest.settings.employee-0001')).toBeNull();
    await router.navigateByUrl('/workspace/packages');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(compiled.querySelector<HTMLSelectElement>('select[aria-label="Rows per page"]')?.value).toBe('10');
    expect(compiled.querySelector('thead th button span')?.textContent?.trim()).toBe('Package');
  });
});
