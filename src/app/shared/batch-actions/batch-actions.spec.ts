import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { App } from '../../app';
import { MASTER_DATA_REPOSITORY } from '../../data/master-data.store';
import { BatchActions } from './batch-actions';
import { FILE_DOWNLOADER } from '../export/record-export';
import { setupAppTest } from '../../testing/app-test-setup';

describe('BatchActions integration', () => {
  setupAppTest();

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

    Array.from(compiled.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Delete selected')?.click();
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
    expect(fixture.nativeElement.textContent).not.toContain('Delete selected');
    expect(fixture.nativeElement.textContent).toContain('Clear selection');
  });
});
