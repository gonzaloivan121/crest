import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { App } from '../../app';
import { MASTER_DATA_REPOSITORY } from '../../data/master-data.store';
import { setupAppTest } from '../../testing/app-test-setup';

describe('WorkspaceTable integration', () => {
  setupAppTest();

  it('keeps the rows-per-page selection in sync with displayed records', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/workspace/packages');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const select = compiled.querySelector<HTMLSelectElement>('select[aria-label="Rows per page"]');
    if (!select) {
      throw new Error('Rows per page control is missing.');
    }

    expect(select.value).toBe('10');
    expect(compiled.querySelectorAll('tbody tr[id^="record-"]')).toHaveLength(10);

    for (const size of [5, 20, 10]) {
      select.value = String(size);
      select.dispatchEvent(new Event('change', { bubbles: true }));
      fixture.detectChanges();
      expect(select.value).toBe(String(size));
      expect(compiled.querySelectorAll('tbody tr[id^="record-"]')).toHaveLength(size);
    }
    select.value = 'all';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    expect(select.value).toBe('all');
    expect(compiled.querySelectorAll('tbody tr[id^="record-"]')).toHaveLength(
      TestBed.inject(MASTER_DATA_REPOSITORY).list('packages').length,
    );
  }, 10_000);
});
