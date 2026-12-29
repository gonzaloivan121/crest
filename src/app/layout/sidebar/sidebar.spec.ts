import { TestBed } from '@angular/core/testing';
import { App } from '../../app';
import { setupAppTest } from '../../testing/app-test-setup';

describe('Sidebar integration', () => {
  setupAppTest();

  it('groups related workspaces in collapsible navigation menus', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    const dropdowns = Array.from(compiled.querySelectorAll('app-sidebar-dropdown'));
    const peopleGroup = dropdowns.find((dropdown) =>
      dropdown.querySelector('button')?.textContent?.includes('People & Access'),
    );
    const dropdownLabels = dropdowns
      .map((dropdown) => dropdown.querySelector('button')?.textContent?.trim())
      .join(' ');

    expect(dropdownLabels).toContain('Product Catalog');
    expect(dropdownLabels).toContain('Cultivation');
    expect(dropdownLabels).toContain('Inventory');
    expect(dropdownLabels).toContain('Transportation');
    expect(
      Array.from(peopleGroup?.querySelectorAll('a[href^="/workspace/"]') ?? [])
        .map((link) => link.getAttribute('href')),
    ).toEqual([
      '/workspace/employees',
      '/workspace/roles',
      '/workspace/permissions',
    ]);

    const peopleToggle = peopleGroup?.querySelector<HTMLButtonElement>('button');
    expect(peopleToggle?.getAttribute('aria-expanded')).toBe('false');
    peopleToggle?.click();
    fixture.detectChanges();
    expect(peopleToggle?.getAttribute('aria-expanded')).toBe('true');
  });

  it('renders decorative registered icons without changing navigation labels', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    const overview = compiled.querySelector<HTMLAnchorElement>('app-sidebar-link a[href="/"]');
    const icon = overview?.querySelector('ng-icon');

    expect(overview?.textContent).toContain('Overview');
    expect(icon?.getAttribute('aria-hidden')).toBe('true');
    expect(icon?.querySelector('svg')).not.toBeNull();
  });

  it('toggles the transportation submenu and removes closed links from focus order', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector(
      '[aria-controls="transportation-submenu"]',
    ) as HTMLButtonElement;
    const submenu = fixture.nativeElement.querySelector(
      '#transportation-submenu',
    ) as HTMLDivElement;

    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(submenu.hasAttribute('inert')).toBe(true);

    button.click();
    fixture.detectChanges();

    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(submenu.hasAttribute('inert')).toBe(false);

    button.click();
    fixture.detectChanges();

    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(submenu.getAttribute('aria-hidden')).toBe('true');
    expect(submenu.hasAttribute('inert')).toBe(true);
    expect(submenu.classList.contains('grid-rows-[0fr]')).toBe(true);
  });
});
