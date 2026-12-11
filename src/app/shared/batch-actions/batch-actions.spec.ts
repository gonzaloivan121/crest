import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { App } from '../../app';
import { AuthService } from '../../auth/auth.service';
import { MASTER_DATA_REPOSITORY } from '../../data/master-data.store';
import { BatchActions } from './batch-actions';
import { FILE_DOWNLOADER } from '../export/record-export';
import { setupAppTest } from '../../testing/app-test-setup';

function closeStatusDialog(page: HTMLElement, label: string): void {
  const dialog = page.querySelector<HTMLDialogElement>('app-status-confirmation dialog');
  if (!dialog) throw new Error('Status confirmation is missing.');
  const button = Array.from(dialog.querySelectorAll<HTMLButtonElement>('button'))
    .find((item) => item.textContent?.trim() === label);
  if (!button) throw new Error(`Missing confirmation button: ${label}.`);
  button.click();
  dialog.dispatchEvent(new Event('animationend'));
}

describe('BatchActions integration', () => {
  setupAppTest();

  it('updates only applicable records in a mixed selection and disables unavailable actions', async () => {
    const repository = TestBed.inject(MASTER_DATA_REPOSITORY);
    const active = repository.create('categories', { categoryName: 'Batch active', status: 'Active' });
    const inactive = repository.create('categories', { categoryName: 'Batch inactive', status: 'Inactive' });
    const untouched = repository.create('categories', { categoryName: 'Batch untouched', status: 'Inactive' });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/workspace/categories');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    const pageSize = page.querySelector<HTMLSelectElement>('select[aria-label="Rows per page"]');
    if (!pageSize) throw new Error('Rows per page control is missing.');
    pageSize.value = 'all';
    pageSize.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();

    const select = (id: string) => {
      const box = page.querySelector<HTMLInputElement>(`#record-${id} input[type="checkbox"]`);
      if (!box) throw new Error('Row checkbox is missing.');
      box.click();
      fixture.detectChanges();
    };
    const button = (label: string) => {
      const result = Array.from(page.querySelectorAll<HTMLButtonElement>('[data-batch-actions] button'))
        .find((item) => item.textContent?.trim() === label);
      if (!result) throw new Error(`Missing ${label} action.`);
      return result;
    };

    select(active.id);
    expect(button('Activate').disabled).toBe(true);
    expect(button('Deactivate').disabled).toBe(false);
    select(inactive.id);
    expect(button('Activate').disabled).toBe(false);
    expect(button('Deactivate').disabled).toBe(false);
    button('Activate').click();
    fixture.detectChanges();
    expect(repository.list('categories').find((record) => record.id === inactive.id)).toBe(inactive);
    expect(page.querySelector('app-status-confirmation')?.textContent).toContain('Batch inactive');
    closeStatusDialog(page, 'Cancel');
    fixture.detectChanges();
    expect(repository.list('categories').find((record) => record.id === inactive.id)).toBe(inactive);
    button('Activate').click();
    fixture.detectChanges();
    closeStatusDialog(page, 'Activate category');
    fixture.detectChanges();
    expect(repository.list('categories').find((record) => record.id === active.id)).toBe(active);
    expect(repository.list('categories').find((record) => record.id === untouched.id)).toBe(untouched);
    expect(repository.list('categories').find((record) => record.id === inactive.id)?.fields['status']).toBe('Active');
    expect(page.querySelector('[role="status"]')?.textContent).toContain('1 category activated');
    expect(button('Activate').disabled).toBe(true);
    expect(button('Deactivate').disabled).toBe(false);

    select(untouched.id);
    button('Deactivate').click();
    fixture.detectChanges();
    closeStatusDialog(page, 'Deactivate category');
    fixture.detectChanges();
    expect(repository.list('categories').find((record) => record.id === untouched.id)).toBe(untouched);
    expect(repository.list('categories').find((record) => record.id === active.id)?.fields['status']).toBe('Inactive');
    expect(button('Activate').disabled).toBe(false);
    expect(button('Deactivate').disabled).toBe(true);

    button('Clear selection').click();
    fixture.detectChanges();
    select(active.id);
    select(inactive.id);
    button('Deactivate').click();
    fixture.detectChanges();
    closeStatusDialog(page, 'Deactivate category');
    fixture.detectChanges();
    expect(repository.list('categories').find((record) => record.id === active.id)?.fields['status']).toBe('Inactive');
    expect(repository.list('categories').find((record) => record.id === inactive.id)?.fields['status']).toBe('Inactive');
    expect(page.querySelector('[role="status"]')?.textContent).toContain('1 category deactivated');
    expect(repository.list('categories').find((record) => record.id === untouched.id)).toBe(untouched);
    button('Clear selection').click();
    fixture.detectChanges();
    expect(page.querySelector('[data-batch-actions]')?.hasAttribute('inert')).toBe(true);
  });

  it('omits status actions for incompatible workspaces and users without update permission', async () => {
    const auth = TestBed.inject(AuthService);
    const hasPermission = auth.hasPermission.bind(auth);
    vi.spyOn(auth, 'hasPermission').mockImplementation((kind, action) =>
      kind === 'categories' && action === 'Update' ? false : hasPermission(kind, action),
    );
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    for (const kind of ['categories', 'addresses', 'tags', 'packages', 'transports', 'harvests']) {
      await router.navigateByUrl(`/workspace/${kind}`);
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
      const page = fixture.nativeElement as HTMLElement;
      const checkbox = page.querySelector<HTMLInputElement>('tbody input[type="checkbox"]');
      if (!checkbox) throw new Error(`Missing row checkbox for ${kind}.`);
      checkbox.click();
      fixture.detectChanges();
      const toolbar = page.querySelector('[data-batch-actions]');
      expect(toolbar?.textContent).not.toContain('Activate');
      expect(toolbar?.textContent).not.toContain('Deactivate');
    }
  });

  it('updates only selected records that remain visible under the current filter', async () => {
    const repository = TestBed.inject(MASTER_DATA_REPOSITORY);
    const visible = repository.create('categories', { categoryName: 'Visible batch', status: 'Active' });
    const hidden = repository.create('categories', { categoryName: 'Hidden batch', status: 'Active' });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/workspace/categories');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    const pageSize = page.querySelector<HTMLSelectElement>('select[aria-label="Rows per page"]');
    if (!pageSize) throw new Error('Rows per page control is missing.');
    pageSize.value = 'all';
    pageSize.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    for (const id of [visible.id, hidden.id]) {
      const box = page.querySelector<HTMLInputElement>(`#record-${id} input[type="checkbox"]`);
      if (!box) throw new Error('Row checkbox is missing.');
      box.click();
      fixture.detectChanges();
    }

    const search = page.querySelector<HTMLInputElement>('input[type="search"]');
    if (!search) throw new Error('Search control is missing.');
    search.value = 'Visible batch';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    Array.from(page.querySelectorAll<HTMLButtonElement>('[data-batch-actions] button'))
      .find((button) => button.textContent?.trim() === 'Deactivate')?.click();
    fixture.detectChanges();
    closeStatusDialog(page, 'Deactivate category');
    fixture.detectChanges();
    expect(repository.list('categories').find((record) => record.id === visible.id)?.fields['status']).toBe('Inactive');
    expect(repository.list('categories').find((record) => record.id === hidden.id)).toBe(hidden);
  });

  it('excludes the signed-in employee from batch deactivation and explains why', async () => {
    const repository = TestBed.inject(MASTER_DATA_REPOSITORY);
    const self = repository.list('employees').find((record) => record.id === 'employee-0001');
    const other = repository.list('employees').find((record) => record.id === 'employee-0002');
    if (!self || !other) throw new Error('Seed employees are missing.');
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/workspace/employees');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    const select = (id: string) => {
      const box = page.querySelector<HTMLInputElement>(`#record-${id} input[type="checkbox"]`);
      if (!box) throw new Error('Employee selection is missing.');
      box.click();
      fixture.detectChanges();
    };
    const deactivate = () => {
      const button = Array.from(page.querySelectorAll<HTMLButtonElement>('[data-batch-actions] button'))
        .find((item) => item.textContent?.trim() === 'Deactivate');
      if (!button) throw new Error('Deactivate action is missing.');
      return button;
    };
    select(self.id);
    expect(deactivate().disabled).toBe(true);
    expect(page.querySelector('[data-batch-actions]')?.textContent).toContain('Your own profile cannot be deactivated');
    select(other.id);
    expect(deactivate().disabled).toBe(false);
    deactivate().click();
    fixture.detectChanges();
    const dialog = page.querySelector('app-status-confirmation');
    expect(dialog?.textContent).toContain('Your own profile will not be deactivated');
    expect(dialog?.querySelectorAll('app-record-reference-list li')).toHaveLength(1);
    expect(dialog?.textContent).toContain(String(other.fields['fullName']));
    expect(repository.list('employees').find((record) => record.id === other.id)).toBe(other);
    closeStatusDialog(page, 'Deactivate employee');
    fixture.detectChanges();
    expect(repository.list('employees').find((record) => record.id === self.id)).toBe(self);
    expect(repository.list('employees').find((record) => record.id === other.id)?.fields['status']).toBe('Inactive');
    expect(TestBed.inject(AuthService).isAuthenticated()).toBe(true);
  });

  it('rejects a status batch if a record changes while confirmation is open', async () => {
    const repository = TestBed.inject(MASTER_DATA_REPOSITORY);
    const first = repository.create('categories', { categoryName: 'First', status: 'Active' });
    const second = repository.create('categories', { categoryName: 'Second', status: 'Active' });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/workspace/categories');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    const pageSize = page.querySelector<HTMLSelectElement>('select[aria-label="Rows per page"]');
    if (!pageSize) throw new Error('Rows per page control is missing.');
    pageSize.value = 'all';
    pageSize.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    for (const id of [first.id, second.id]) {
      const box = page.querySelector<HTMLInputElement>(`#record-${id} input[type="checkbox"]`);
      if (!box) throw new Error('Row checkbox is missing.');
      box.click();
      fixture.detectChanges();
    }
    Array.from(page.querySelectorAll<HTMLButtonElement>('[data-batch-actions] button'))
      .find((button) => button.textContent?.trim() === 'Deactivate')?.click();
    fixture.detectChanges();
    repository.update('categories', second.id, { ...second.fields, status: 'Inactive' });
    closeStatusDialog(page, 'Deactivate categories');
    fixture.detectChanges();
    expect(repository.list('categories').find((record) => record.id === first.id)).toBe(first);
    expect(page.querySelector('[role="status"]')?.textContent).toContain('record status has changed');
  });

  it('selects rows, shows the selected count, exports them and deletes them in a batch', async () => {
    const downloads: { name: string; blob: Blob }[] = [];
    TestBed.overrideProvider(FILE_DOWNLOADER, {
      useValue: (name: string, blob: Blob) => downloads.push({ name, blob }),
    });
    const repository = TestBed.inject(MASTER_DATA_REPOSITORY);
    const first = repository.create('categories', { categoryName: 'Batch one', description: '', status: 'Active' });
    const second = repository.create('categories', { categoryName: 'Batch two', description: '', status: 'Active' });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/workspace/categories');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    const pageSize = compiled.querySelector<HTMLSelectElement>('select[aria-label="Rows per page"]');
    if (!pageSize) throw new Error('Rows per page control is missing.');
    pageSize.value = 'all';
    pageSize.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    expect(compiled.querySelector('[data-batch-actions]')?.hasAttribute('inert')).toBe(true);

    for (const id of [first.id, second.id]) {
      const box = compiled.querySelector<HTMLInputElement>(`#record-${id} input[type="checkbox"]`);
      if (!box) throw new Error('Row checkbox is missing.');
      box.dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: id === second.id }));
      fixture.detectChanges();
    }
    expect(compiled.textContent).toContain('2 selected');
    const header = compiled.querySelector<HTMLInputElement>('thead input[type="checkbox"]');
    expect(header?.indeterminate).toBe(true);

    for (const format of ['CSV', 'JSON', 'Excel (XLSX)']) {
      const trigger = compiled.querySelector<HTMLButtonElement>('button[aria-haspopup="menu"]');
      expect(compiled.querySelector('[role="menu"]')).toBeNull();
      trigger?.click();
      fixture.detectChanges();
      expect(trigger?.getAttribute('aria-expanded')).toBe('true');
      compiled.querySelector<HTMLButtonElement>(
        `[role="menuitem"][aria-label="Export selected rows as ${format}"]`,
      )?.click();
      fixture.detectChanges();
      expect(compiled.querySelector('[role="menu"]')).toBeNull();
    }
    compiled.querySelector<HTMLButtonElement>('button[aria-haspopup="menu"]')?.click();
    fixture.detectChanges();
    compiled.querySelector('[role="menu"]')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(compiled.querySelector('[role="menu"]')).toBeNull();
    expect(downloads).toHaveLength(3);
    expect(downloads[0].name).toMatch(/^categories-\d{4}-\d{2}-\d{2}\.csv$/);
    expect(await downloads[0].blob.text()).toContain('Batch two');
    expect(await downloads[1].blob.text()).toContain('Batch two');

    Array.from(compiled.querySelectorAll('button'))
      .find((button) => button.textContent?.trim() === 'Clear selection')?.click();
    fixture.detectChanges();
    expect(compiled.querySelector('[data-batch-actions]')?.hasAttribute('inert')).toBe(true);
    for (const id of [first.id, second.id]) {
      compiled.querySelector<HTMLInputElement>(`#record-${id} input[type="checkbox"]`)?.click();
      fixture.detectChanges();
    }

    Array.from(compiled.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Delete')?.click();
    fixture.detectChanges();
    const dialog = compiled.querySelector<HTMLDialogElement>('dialog');
    if (!dialog) throw new Error('Batch delete confirmation is missing.');
    expect(dialog.textContent).toContain('2 categories');
    Array.from(dialog.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Delete 2 categories')?.click();
    dialog.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();
    expect(repository.list('categories').some((r) => r.id === first.id || r.id === second.id)).toBe(false);
    expect(compiled.querySelector('[data-batch-actions]')?.hasAttribute('inert')).toBe(true);
  });

  it('omits deletion when the caller does not have permission', () => {
    const fixture = TestBed.createComponent(BatchActions);
    fixture.componentRef.setInput('selectedCount', 1);
    fixture.componentRef.setInput('canDelete', false);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="toolbar"]')?.getAttribute('aria-label'))
      .toBe('Batch actions for 1 selected row');
    expect(fixture.nativeElement.textContent).not.toContain('Delete');
    expect(fixture.nativeElement.textContent).toContain('Clear selection');
  });
});
