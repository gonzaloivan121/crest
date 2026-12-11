import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { App } from '../../app';
import { entityKinds } from '../../domain/master-data';
import { setupAppTest } from '../../testing/app-test-setup';
import { ReferenceLink } from './reference-link';

describe('ReferenceLink integration', () => {
  setupAppTest();

  it('groups role preview permissions under one label and preserves nested links', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/workspace/employees');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const roleLink = compiled.querySelector<HTMLAnchorElement>(
      '#record-employee-0001 a[href="/workspace/roles/role-0001"]',
    );
    expect(roleLink).not.toBeNull();
    roleLink?.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
    fixture.detectChanges();

    const previewId = roleLink?.getAttribute('aria-controls');
    const preview = previewId ? compiled.querySelector<HTMLElement>(`#${previewId}`) : null;
    const details = preview?.querySelector(':scope > dl');
    const formattedTimestamp = new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium', timeStyle: 'medium',
    }).format(new Date('2024-01-01T00:00:00.000Z'));
    for (const label of ['Created at', 'Updated at']) {
      const row = Array.from(details?.children ?? []).find(
        (child) => child.querySelector(':scope > dt')?.textContent?.trim() === label,
      );
      expect(row?.querySelector(':scope > dd')?.textContent?.trim()).toBe(formattedTimestamp);
    }
    const permissionGroups = Array.from(details?.children ?? []).filter(
      (row) => row.querySelector(':scope > dt')?.textContent?.trim() === 'Permissions',
    );
    expect(permissionGroups).toHaveLength(1);
    const permissionGroup = permissionGroups[0];
    expect(permissionGroup.querySelectorAll(':scope > dd')).toHaveLength(entityKinds.length * 4);
    const firstPermission = permissionGroup.querySelector<HTMLAnchorElement>(
      ':scope > dd > app-reference-link > div > a[href="/workspace/permissions/permission-0001"]',
    );
    expect(firstPermission?.textContent?.trim()).toBe('Create Employees');
    expect(permissionGroup.querySelector(
      ':scope > dd > app-reference-link > div > a[href="/workspace/permissions/permission-0002"]',
    )?.textContent?.trim()).toBe('Read Employees');
    expect(details?.querySelector(':scope > div > dt')?.textContent).not.toBe('ID');

    firstPermission?.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
    fixture.detectChanges();
    const nestedId = firstPermission?.getAttribute('aria-controls');
    const nestedPreview = nestedId ? compiled.querySelector<HTMLElement>(`#${nestedId}`) : null;
    expect(nestedPreview?.textContent).toContain('Workspace');
    expect(nestedPreview?.textContent).not.toContain('permission-0001');
    const nestedDetails = nestedPreview?.querySelector(':scope > dl');
    for (const label of ['Created at', 'Updated at']) {
      const row = Array.from(nestedDetails?.children ?? []).find(
        (child) => child.querySelector(':scope > dt')?.textContent?.trim() === label,
      );
      expect(row?.querySelector(':scope > dd')?.textContent?.trim()).toBe(formattedTimestamp);
    }

    const descriptionId = roleLink?.getAttribute('aria-describedby');
    const description = descriptionId ? compiled.querySelector(`#${descriptionId}`)?.textContent : '';
    expect(description).toContain('Permissions: Create Employees, Read Employees');
    expect(description).toContain(`Created at: ${formattedTimestamp}`);
  });

  it('navigates from a transport driver link to that driver record', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/workspace/transports');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const driverLink = compiled.querySelector(
      '#record-transport-0002 a',
    ) as HTMLAnchorElement | null;
    expect(driverLink?.getAttribute('href')).toBe('/workspace/drivers/driver-0002');

    driverLink?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    const driverRow = compiled.querySelector('#record-driver-0002');
    expect(router.url).toBe('/workspace/drivers/driver-0002');
    expect(driverRow?.getAttribute('aria-current')).toBe('true');
  }, 10_000);

  it('links Tag assignments to their Package or Plant records', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/workspace/tags');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(
      compiled.querySelector('#record-tag-0001 a[href="/workspace/packages/package-0001"]'),
    ).not.toBeNull();
    expect(
      compiled.querySelector('#record-tag-0002 a[href="/workspace/plants/plant-0001"]'),
    ).not.toBeNull();
  });

  it('keeps continuation fields grouped and closes its preview after hover leaves', async () => {
    const fixture = TestBed.createComponent(ReferenceLink);
    fixture.componentRef.setInput('kind', 'categories');
    fixture.componentRef.setInput('recordId', 'category-0001');
    fixture.componentRef.setInput('label', 'Usable cannabis');
    fixture.componentRef.setInput('descriptionId', 'category-preview');
    fixture.componentRef.setInput('preview', {
      label: 'Usable cannabis',
      fields: [
        { label: 'Permissions', value: 'Create Employees' },
        { label: 'Permissions', value: 'Read Employees', continuation: true },
      ],
    });
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const description = compiled.querySelector('#category-preview');
    expect(description?.textContent).toContain(
      'Permissions: Create Employees, Read Employees',
    );

    const container = compiled.querySelector('div');
    const popover = compiled.querySelector<HTMLElement>('[popover="manual"]');
    expect(popover?.querySelector('dl')).toBeNull();
    container?.dispatchEvent(new MouseEvent('mouseenter'));
    fixture.detectChanges();
    expect(popover?.classList.contains('hidden')).toBe(false);
    expect(popover?.querySelector('dl')).not.toBeNull();

    container?.dispatchEvent(new MouseEvent('mouseleave'));
    await new Promise((resolve) => setTimeout(resolve, 140));
    fixture.detectChanges();
    expect(popover?.classList.contains('hidden')).toBe(true);
    expect(popover?.querySelector('dl')).toBeNull();
    fixture.destroy();
  });
});
