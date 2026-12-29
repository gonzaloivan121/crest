import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { App } from '../../app';
import { setupAppTest } from '../../testing/app-test-setup';

describe('DashboardPage integration', () => {
  setupAppTest();

  it('should render the operations dashboard', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/');
    fixture.detectChanges();
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Operations overview');
    const link = compiled.querySelector('app-dashboard-page aside a[href="/workspace/addresses"]');
    expect(link?.textContent?.trim()).toBe('Review workspace records');
    expect(link?.querySelector('ng-icon')?.getAttribute('aria-hidden')).toBe('true');
    expect(link?.querySelector('ng-icon svg')).toBeTruthy();
  });
});
