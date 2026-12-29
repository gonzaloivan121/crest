import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { App } from '../../app';
import { setupAppTest } from '../../testing/app-test-setup';
import { chooseOption, openSelect } from '../../testing/searchable-select';
import { SettingsService } from './settings.service';
import { FilterPresetsService } from './filter-presets.service';

describe('SettingsPage integration', () => {
  setupAppTest();

  const presetId = () => TestBed.inject(FilterPresetsService).presets()[0].id;

  it('displays the correct workspace when opening and switching preset editors', async () => {
    const presets = TestBed.inject(FilterPresetsService);
    presets.save({ name: 'Transport preset', kind: 'transports', query: '', filters: {}, favorite: false });
    presets.save({ name: 'Category preset', kind: 'categories', query: '', filters: {}, favorite: false });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/settings');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const panel = root.querySelector<HTMLElement>('#filter-preset-editor')!;
    expect(panel.hasAttribute('inert')).toBe(true);
    const editTransport = root.querySelector<HTMLButtonElement>('button[aria-label="Edit Transport preset"]')!;
    editTransport.click();
    fixture.detectChanges();
    const select = panel.querySelector<HTMLSelectElement>('select')!;
    expect(panel.hasAttribute('inert')).toBe(false);
    expect(editTransport.getAttribute('aria-expanded')).toBe('true');
    expect(select.value).toBe('transports');
    expect(select.selectedOptions[0].textContent?.trim()).toBe('Transports');
    root.querySelector<HTMLButtonElement>('button[aria-label="Edit Category preset"]')?.click();
    fixture.detectChanges();
    expect(select.value).toBe('categories');
    expect(select.selectedOptions[0].textContent?.trim()).toBe('Categories');
    Array.from(panel.querySelectorAll<HTMLButtonElement>('button'))
      .find((button) => button.textContent?.trim() === 'Cancel')?.click();
    fixture.detectChanges();
    expect(panel.hasAttribute('inert')).toBe(true);
  });

  it('only deletes a preset after confirmation and preserves it when cancelled', async () => {
    const presets = TestBed.inject(FilterPresetsService);
    presets.save({ name: 'Keep', kind: 'categories', query: '', filters: {}, favorite: false });
    presets.save({ name: 'Delete me', kind: 'transports', query: '', filters: {}, favorite: false });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/settings');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLButtonElement>('button[aria-label="Edit Delete me"]')?.click();
    fixture.detectChanges();
    const deleteButton = root.querySelector<HTMLButtonElement>('button[aria-label="Delete Delete me"]')!;
    deleteButton.click();
    fixture.detectChanges();
    let dialog = root.querySelector<HTMLDialogElement>('dialog')!;
    expect(dialog.textContent).toContain('Confirm filter preset deletion');
    expect(dialog.textContent).toContain('Delete me');
    expect(presets.presets()).toHaveLength(2);
    Array.from(dialog.querySelectorAll('button')).find((button) => button.textContent?.trim() === 'Cancel')?.click();
    fixture.detectChanges();
    dialog.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();
    expect(root.querySelector('dialog')).toBeNull();
    expect(presets.presets()).toHaveLength(2);
    expect(root.querySelector('#filter-preset-editor')?.hasAttribute('inert')).toBe(false);

    deleteButton.click();
    fixture.detectChanges();
    dialog = root.querySelector<HTMLDialogElement>('dialog')!;
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    fixture.detectChanges();
    dialog.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();
    expect(presets.presets()).toHaveLength(2);

    deleteButton.click();
    fixture.detectChanges();
    dialog = root.querySelector<HTMLDialogElement>('dialog')!;
    Array.from(dialog.querySelectorAll('button')).find((button) => button.textContent?.trim() === 'Delete filter preset')?.click();
    fixture.detectChanges();
    expect(presets.presets()).toHaveLength(2);
    dialog.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(presets.presets().map((preset) => preset.name)).toEqual(['Keep']);
    expect(root.querySelector('#filter-preset-editor')?.hasAttribute('inert')).toBe(true);
    expect(document.activeElement?.textContent?.trim()).toBe('Create filter preset');
  });

  it('saves table filters, applies them, and edits and deletes them in settings', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/workspace/categories');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLButtonElement>('button[aria-controls="workspace-filters-panel"]')?.click();
    const search = root.querySelector<HTMLInputElement>('#data-toolbar-search')!;
    search.value = 'cannabis';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    const activeStatus = root.querySelector<HTMLInputElement>('[aria-label="Status filter options"] input')!;
    activeStatus.click();
    fixture.detectChanges();
    const name = root.querySelector<HTMLInputElement>('app-table-filter-presets input')!;
    name.value = 'Cannabis';
    name.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    root.querySelector<HTMLFormElement>('app-table-filter-presets form')?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    const status = root.querySelector('app-table-filter-presets [role="status"]')!;
    expect(status.querySelector('strong')?.textContent).toBe('Cannabis');
    expect(status.textContent?.replace(/\s+/g, ' ').trim()).toBe('Saved Cannabis. Manage presets in Settings.');
    search.value = '';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    activeStatus.click();
    fixture.detectChanges();
    expect(activeStatus.checked).toBe(false);
    chooseOption(fixture, 'saved-filter-preset', presetId());
    Array.from(root.querySelectorAll<HTMLButtonElement>('app-table-filter-presets button')).find((button) => button.textContent?.trim() === 'Apply')?.click();
    fixture.detectChanges();
    expect(status.textContent?.replace(/\s+/g, ' ').trim()).toBe('Applied Cannabis.');
    expect(search.value).toBe('cannabis');
    expect(activeStatus.checked).toBe(true);
    TestBed.inject(SettingsService).update({ columns: { categories: [{ key: 'status', visible: false }] } });
    fixture.detectChanges();
    expect(root.querySelector('[aria-label="Status filter options"] input:checked')).not.toBeNull();

    const manageLink = root.querySelector<HTMLAnchorElement>('app-table-filter-presets a')!;
    expect(manageLink.getAttribute('href')).toBe('/settings#filters');
    manageLink.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(router.url).toBe('/settings#filters');
    expect(document.activeElement).toBe(root.querySelector('#filters'));
    root.querySelector<HTMLButtonElement>('button[aria-label="Favorite Cannabis"]')?.click();
    fixture.detectChanges();
    root.querySelector<HTMLButtonElement>('button[aria-label="Edit Cannabis"]')?.click();
    fixture.detectChanges();
    const editor = root.querySelector('app-filter-presets form')!;
    expect(editor.querySelector<HTMLInputElement>('[aria-label="Status filter options"] input')?.checked).toBe(true);
    editor.querySelector<HTMLInputElement>('[aria-label="Status filter options"] input')?.click();
    const editorName = editor.querySelector<HTMLInputElement>('input')!;
    editorName.value = 'Edited';
    editorName.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    editor.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(root.querySelector('button[aria-label="Remove favorite Edited"]')).not.toBeNull();
    await router.navigateByUrl('/workspace/categories');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    root.querySelector<HTMLButtonElement>('button[aria-controls="workspace-filters-panel"]')?.click();
    fixture.detectChanges();
    expect(openSelect(fixture, 'saved-filter-preset')[1].textContent).toContain('Edited');
    chooseOption(fixture, 'saved-filter-preset', presetId());
    Array.from(root.querySelectorAll<HTMLButtonElement>('app-table-filter-presets button')).find((button) => button.textContent?.trim() === 'Apply')?.click();
    fixture.detectChanges();
    expect(root.querySelector<HTMLInputElement>('#data-toolbar-search')?.value).toBe('cannabis');
    expect(root.querySelector('[aria-label="Status filter options"] input:checked')).toBeNull();
    await router.navigateByUrl('/settings');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    root.querySelector<HTMLButtonElement>('button[aria-label="Delete Edited"]')?.click();
    fixture.detectChanges();
    const dialog = root.querySelector<HTMLDialogElement>('dialog')!;
    Array.from(dialog.querySelectorAll('button')).find((button) => button.textContent?.trim() === 'Delete filter preset')?.click();
    fixture.detectChanges();
    dialog.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();
    expect(root.querySelector('app-filter-presets')?.textContent).toContain('No saved filters yet.');
  });

  it('creates a preset from settings', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/settings');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    Array.from(root.querySelectorAll<HTMLButtonElement>('app-filter-presets button'))
      .find((button) => button.textContent?.trim() === 'Create filter preset')?.click();
    fixture.detectChanges();
    const form = root.querySelector<HTMLFormElement>('app-filter-presets form')!;
    const workspace = form.querySelector<HTMLSelectElement>('select')!;
    workspace.value = 'categories';
    workspace.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    const name = form.querySelector<HTMLInputElement>('input')!;
    name.value = 'Active categories';
    name.dispatchEvent(new Event('input', { bubbles: true }));
    form.querySelector<HTMLInputElement>('[aria-label="Status filter options"] input')?.click();
    fixture.detectChanges();
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/workspace/categories');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    chooseOption(fixture, 'saved-filter-preset', presetId());
    Array.from(root.querySelectorAll<HTMLButtonElement>('app-table-filter-presets button'))
      .find((button) => button.textContent?.trim() === 'Apply')?.click();
    fixture.detectChanges();
    expect(root.querySelector<HTMLInputElement>('[aria-label="Status filter options"] input')?.checked).toBe(true);
  });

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
