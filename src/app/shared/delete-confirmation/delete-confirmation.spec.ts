import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { App } from '../../app';
import { MASTER_DATA_REPOSITORY } from '../../data/master-data.store';
import { setupAppTest } from '../../testing/app-test-setup';

describe('DeleteConfirmation integration', () => {
  setupAppTest();

  it('deletes only after the confirmation closes and moves focus to the page heading', async () => {
    const repository = TestBed.inject(MASTER_DATA_REPOSITORY);
    const record = repository.create('categories', {
      categoryName: 'Temporary category',
      description: '',
      status: 'Active',
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/workspace/categories');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    const pageSize = compiled.querySelector<HTMLSelectElement>('select[aria-label="Rows per page"]');
    if (!pageSize) {
      throw new Error('Rows per page control is missing.');
    }
    pageSize.value = 'all';
    pageSize.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    const deleteButton = compiled.querySelector<HTMLButtonElement>(
      `#record-${record.id} button[aria-label^="Delete "]`,
    );
    if (!deleteButton) {
      throw new Error('Delete button is missing.');
    }
    deleteButton.focus();
    deleteButton.click();
    fixture.detectChanges();
    const dialog = compiled.querySelector<HTMLDialogElement>('dialog');
    if (!dialog) {
      throw new Error('Delete confirmation is missing.');
    }
    const targetLink = dialog.querySelector<HTMLAnchorElement>(`a[href="/workspace/categories/${record.id}"]`);
    expect(targetLink).toBeTruthy();
    expect(dialog.querySelector(`#${targetLink?.getAttribute('aria-describedby')}`)?.textContent)
      .toContain('Temporary category');
    Array.from(dialog.querySelectorAll('button')).find(
      (button) => button.textContent?.trim() === 'Delete record',
    )?.click();
    fixture.detectChanges();
    expect(repository.list('categories').some((item) => item.id === record.id)).toBe(true);
    dialog.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();
    expect(repository.list('categories').some((item) => item.id === record.id)).toBe(false);
    expect(document.activeElement).toBe(compiled.querySelector('#page-title'));
  });
});
