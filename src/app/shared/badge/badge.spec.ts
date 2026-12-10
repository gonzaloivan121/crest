import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { App } from '../../app';
import { MASTER_DATA_REPOSITORY } from '../../data/master-data.store';
import { setupAppTest } from '../../testing/app-test-setup';

describe('Badge integration', () => {
  setupAppTest();

  it('renders reusable badges with distinct tones for record statuses', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/workspace/packages');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const badge = (recordId: string) =>
      compiled.querySelector<HTMLElement>(`#record-${recordId} app-badge span`);
    expect(badge('package-0001')?.textContent?.trim()).toBe('Active');
    expect(badge('package-0001')?.classList.contains('bg-[#dcfce7]')).toBe(true);
    expect(badge('package-0006')?.textContent?.trim()).toBe('On hold');
    expect(badge('package-0006')?.classList.contains('bg-[#fef3c7]')).toBe(true);
    expect(badge('package-0003')?.classList.contains('bg-[#f1f5f9]')).toBe(true);

    const store = TestBed.inject(MASTER_DATA_REPOSITORY);
    const first = store.list('packages')[0];
    store.update('packages', first.id, { ...first.fields, status: 'Unrecognized' });
    fixture.detectChanges();
    expect(badge('package-0001')?.textContent?.trim()).toBe('Unrecognized');
    expect(badge('package-0001')?.classList.contains('bg-[#f1f5f9]')).toBe(true);

    await router.navigateByUrl('/workspace/employees');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const employee = store.list('employees')[1];
    store.update('employees', employee.id, { ...employee.fields, status: 'Inactive' });
    fixture.detectChanges();
    expect(badge('employee-0002')?.textContent?.trim()).toBe('Inactive');
    expect(badge('employee-0002')?.classList.contains('bg-[#fee2e2]')).toBe(true);
    expect(compiled.querySelector('[aria-live="polite"] app-badge')?.textContent).toContain('0 active');
  });
});
