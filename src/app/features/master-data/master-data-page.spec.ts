import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { App } from '../../app';
import { setupAppTest } from '../../testing/app-test-setup';

describe('MasterDataPage integration', () => {
  setupAppTest();

  it('shows referencing transports and blocks deletion of a referenced vehicle', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/workspace/vehicles');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(
      Array.from(compiled.querySelectorAll('thead th')).map((header) =>
        header.querySelector('button span')?.textContent?.trim(),
      ).filter(Boolean),
    ).toEqual(['Make', 'Model', 'Description', 'License plate', 'VIN', 'Status', 'Created at', 'Updated at']);
    const vehicleCells = Array.from(
      compiled.querySelectorAll('#record-vehicle-0001 td'),
    ).map((cell) => cell.textContent?.trim());
    expect(vehicleCells?.slice(1, 7)).toEqual([
      'Ford',
      'Transit 250',
      'Cargo van',
      'NJ T82-KLM',
      'DEMO-VIN-0001',
      'Active',
    ]);

    compiled.querySelector<HTMLButtonElement>(
      'button[aria-label="Delete Ford Transit 250"]',
    )?.click();
    fixture.detectChanges();

    const confirmation = compiled.querySelector('[aria-label="Confirm record deletion"]');
    expect(confirmation?.textContent).toContain('referenced by');
    expect(confirmation?.textContent).toContain('TR-2026-0001');
    expect(confirmation?.textContent).toContain('TR-2026-0009');
    expect(
      confirmation?.querySelector<HTMLButtonElement>('button[disabled]')?.textContent,
    ).toContain('Resolve references first');
    const referencedTransport = confirmation?.querySelector<HTMLAnchorElement>(
      'a[aria-haspopup="dialog"][href="/workspace/transports/transport-0001"]',
    );
    expect(referencedTransport).not.toBeNull();
    referencedTransport?.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
    fixture.detectChanges();
    const transportPreview = confirmation?.querySelector<HTMLElement>('[role="dialog"]');
    expect(transportPreview?.textContent).toContain('Referenced record');
    expect(transportPreview?.textContent).toContain('TR-2026-0001');
    const driverReference = transportPreview?.querySelector<HTMLAnchorElement>(
      'a[aria-haspopup="dialog"][href="/workspace/drivers/driver-0001"]',
    );
    const vehicleReference = transportPreview?.querySelector<HTMLAnchorElement>(
      'a[aria-haspopup="dialog"][href="/workspace/vehicles/vehicle-0001"]',
    );
    expect(driverReference?.textContent?.trim()).toBe('Jordan Lee');
    expect(vehicleReference?.textContent?.trim()).toBe('Ford Transit 250 (NJ T82-KLM)');

    driverReference?.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
    fixture.detectChanges();
    const driverPreviewId = driverReference?.getAttribute('aria-controls');
    const driverPreview = driverPreviewId
      ? compiled.querySelector<HTMLElement>(`#${driverPreviewId}`)
      : null;
    expect(driverPreview?.textContent).toContain('Driver license number');
    expect(driverPreview?.textContent).toContain('NJ-D-204815');

    vehicleReference?.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
    fixture.detectChanges();
    const vehiclePreviewId = vehicleReference?.getAttribute('aria-controls');
    const vehiclePreview = vehiclePreviewId
      ? compiled.querySelector<HTMLElement>(`#${vehiclePreviewId}`)
      : null;
    expect(vehiclePreview?.classList.contains('hidden')).toBe(false);
    expect(vehiclePreview?.textContent).toContain('NJ T82-KLM');
    expect(compiled.querySelectorAll('tbody tr')).toHaveLength(10);
  });

  it('links Items to categories and blocks deleting a referenced category', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/workspace/items');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const categoryLink = compiled.querySelector<HTMLAnchorElement>(
      '#record-item-0001 a[href="/workspace/categories/category-0001"]',
    );
    expect(categoryLink?.textContent?.trim()).toBe('Usable cannabis');
    expect(categoryLink?.getAttribute('aria-describedby')).toBe(
      'reference-preview-item-0001-categoryId',
    );
    categoryLink?.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
    fixture.detectChanges();
    const categoryPopover = compiled.querySelector<HTMLElement>('[role="dialog"]');
    expect(categoryLink?.hasAttribute('title')).toBe(false);
    expect(categoryPopover?.getAttribute('popover')).toBe('manual');
    expect(categoryPopover?.className).toContain('position-area:block-end_span-inline-start');
    expect(categoryPopover?.className).toContain('transition-discrete');
    expect(categoryPopover?.className).toContain('rounded-xl');
    expect(categoryPopover?.textContent).toContain('Referenced record');
    expect(categoryPopover?.textContent).toContain('Description');
    expect(categoryPopover?.textContent).toContain('Finished and packaged cannabis products.');
    const viewRecordLink = categoryPopover?.querySelector<HTMLAnchorElement>(
      'a[href="/workspace/categories/category-0001"]',
    );
    expect(viewRecordLink?.textContent?.trim()).toBe('View record');

    categoryLink?.parentElement?.dispatchEvent(new MouseEvent('mouseleave'));
    categoryPopover?.dispatchEvent(new MouseEvent('mouseenter'));
    await new Promise((resolve) => setTimeout(resolve, 150));
    fixture.detectChanges();
    expect(categoryPopover?.classList.contains('hidden')).toBe(false);

    categoryLink?.focus();
    fixture.detectChanges();
    categoryLink?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    fixture.detectChanges();
    expect(categoryPopover?.classList.contains('hidden')).toBe(true);

    const addItemButton = Array.from(compiled.querySelectorAll('button')).find(
      (button) => button.textContent?.includes('Add Item'),
    );
    addItemButton?.click();
    fixture.detectChanges();
    expect(
      compiled.querySelector('#field-categoryId option[value="category-0001"]')?.textContent?.trim(),
    ).toBe('Usable cannabis');

    await router.navigateByUrl('/workspace/categories');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    compiled.querySelector<HTMLButtonElement>(
      'button[aria-label="Delete Usable cannabis"]',
    )?.click();
    fixture.detectChanges();

    const confirmation = compiled.querySelector('[aria-label="Confirm record deletion"]');
    expect(confirmation?.textContent).toContain('Item');
    expect(
      confirmation?.querySelector('a[href="/workspace/items/item-0001"]'),
    ).not.toBeNull();
    expect(
      confirmation?.querySelector<HTMLButtonElement>('button[disabled]')?.textContent,
    ).toContain('Resolve references first');
  });
});
