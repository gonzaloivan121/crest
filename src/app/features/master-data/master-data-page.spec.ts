import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { App } from '../../app';
import { MASTER_DATA_REPOSITORY } from '../../data/master-data.store';
import { setupAppTest } from '../../testing/app-test-setup';
import { openSelect } from '../../testing/searchable-select';

describe('MasterDataPage integration', () => {
  setupAppTest();

  it('announces a new record with a link to its row', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/workspace/categories');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    Array.from(page.querySelectorAll('button'))
      .find((button) => button.textContent?.includes('Add Category'))?.click();
    fixture.detectChanges();
    const name = page.querySelector<HTMLInputElement>('#field-categoryName');
    if (!name) throw new Error('Category name field is missing.');
    name.value = 'New category';
    name.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    page.querySelector<HTMLButtonElement>('dialog button[type="submit"]')?.click();
    page.querySelector('dialog')?.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();

    const created = TestBed.inject(MASTER_DATA_REPOSITORY).list('categories').at(-1);
    const notice = page.querySelector('[role="status"]');
    expect(notice?.querySelector('strong')?.textContent).toBe('New category');
    const link = notice?.querySelector<HTMLAnchorElement>(`a[href="/workspace/categories/${created?.id}"]`);
    expect(link).toBeTruthy();
    link?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(page.querySelector(`#record-${created?.id}`)?.getAttribute('aria-current')).toBe('true');
  });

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
    expect(confirmation?.textContent).toContain('TRA-2026-0007');
    expect(confirmation?.textContent).toContain('TRA-2027-0014');
    expect(
      confirmation?.querySelector<HTMLButtonElement>('button[disabled]')?.textContent,
    ).toContain('Resolve references first');
    const referencedTransport = confirmation?.querySelector<HTMLAnchorElement>(
      'a[aria-haspopup="dialog"][href="/workspace/transports/transport-0007"]',
    );
    expect(referencedTransport).not.toBeNull();
    referencedTransport?.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
    fixture.detectChanges();
    const transportPreview = confirmation?.querySelector<HTMLElement>(
      `#${referencedTransport?.getAttribute('aria-controls')}`,
    );
    expect(transportPreview?.textContent).toContain('Referenced record');
    expect(transportPreview?.textContent).toContain('TRA-2026-0007');
    const driverReference = transportPreview?.querySelector<HTMLAnchorElement>(
      'a[aria-haspopup="dialog"][href="/workspace/drivers/driver-0001"]',
    );
    const vehicleReference = transportPreview?.querySelector<HTMLAnchorElement>(
      'a[aria-haspopup="dialog"][href="/workspace/vehicles/vehicle-0001"]',
    );
    expect(driverReference?.textContent?.trim()).toBe('Avery Thompson');
    expect(vehicleReference?.textContent?.trim()).toBe('Ford Transit 250 (NJ T82-KLM)');

    driverReference?.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
    fixture.detectChanges();
    const driverPreviewId = driverReference?.getAttribute('aria-controls');
    const driverPreview = driverPreviewId
      ? compiled.querySelector<HTMLElement>(`#${driverPreviewId}`)
      : null;
    expect(driverPreview?.textContent).toContain('Driver license number');
    expect(driverPreview?.textContent).toContain('NJ-D-236552');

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
    const categoryPopover = compiled.querySelector<HTMLElement>('#record-item-0001 [role="dialog"]');
    expect(categoryLink?.hasAttribute('title')).toBe(false);
    expect(categoryPopover?.getAttribute('popover')).toBe('manual');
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
      openSelect(fixture, 'field-categoryId')
        .find((option) => option.dataset['value'] === 'category-0001')?.textContent?.trim(),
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

  it('selects a whole page and blocks bulk deletion when any selected record is referenced', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/workspace/categories');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    const pageSize = page.querySelector<HTMLSelectElement>('select[aria-label="Rows per page"]');
    if (!pageSize) throw new Error('Rows per page control is missing.');
    pageSize.value = 'all';
    pageSize.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();

    const selectPage = page.querySelector<HTMLInputElement>(
      'thead input[aria-label="Select all rows on this page"]',
    );
    if (!selectPage) throw new Error('Select-page control is missing.');
    selectPage.click();
    fixture.detectChanges();
    expect(page.textContent).toContain('7 selected');
    expect(selectPage.checked).toBe(true);

    Array.from(page.querySelectorAll('button'))
      .find((button) => button.textContent?.trim() === 'Delete')?.click();
    fixture.detectChanges();
    const confirmation = page.querySelector('[aria-label="Confirm record deletion"]');
    expect(confirmation?.textContent).toContain('referenced by');
    expect(
      confirmation?.querySelector<HTMLButtonElement>('button[disabled]')?.textContent,
    ).toContain('Resolve references first');
    Array.from(confirmation?.querySelectorAll('button') ?? [])
      .find((button) => button.textContent?.trim() === 'Cancel')?.click();
    fixture.detectChanges();
  });

  it('opens the page containing a target record and falls back to the first page for a missing ID', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/workspace/packages/package-0051');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelector('#record-package-0051')?.getAttribute('aria-current')).toBe('true');
    expect(page.textContent).toContain('Page 6 of');

    await router.navigateByUrl('/workspace/packages/missing-package');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(page.querySelector('tbody tr')?.id).toBe('record-package-0001');

    await router.navigateByUrl('/workspace/not-an-entity');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(page.querySelector('section[aria-labelledby="page-title"]')).toBeNull();
  });

  it('updates a record, searches the result set, and cycles the sort direction', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/workspace/categories');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    page.querySelector<HTMLTableRowElement>('#record-category-0001 button')?.click();
    fixture.detectChanges();
    const nameInput = page.querySelector<HTMLInputElement>(
      'dialog form input[type="text"]',
    );
    if (!nameInput) throw new Error('Category name field is missing.');
    nameInput.value = 'Updated Cannabis';
    nameInput.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    page.querySelector<HTMLButtonElement>('dialog button[type="submit"]')?.click();
    await new Promise((resolve) => setTimeout(resolve, 260));
    fixture.detectChanges();
    expect(page.querySelector('#record-category-0001')?.textContent).toContain('Updated Cannabis');
    expect(page.querySelector('[role="status"]')?.textContent).toContain(
      'Category has been updated.',
    );

    const search = page.querySelector<HTMLInputElement>('#data-toolbar-search');
    if (!search) throw new Error('Search field is missing.');
    search.value = 'Capsule';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(page.querySelectorAll('tbody tr')).toHaveLength(1);
    expect(page.querySelector('tbody tr')?.textContent).toContain('Capsule');

    const categoryHeader = Array.from(page.querySelectorAll<HTMLButtonElement>('thead button')).find(
      (button) => button.textContent?.trim().startsWith('Category'),
    );
    categoryHeader?.click();
    fixture.detectChanges();
    categoryHeader?.click();
    fixture.detectChanges();
    categoryHeader?.click();
    fixture.detectChanges();
  });

  it('deletes an unreferenced record and announces the result', async () => {
    const repository = TestBed.inject(MASTER_DATA_REPOSITORY);
    for (const item of repository.list('items').filter(
      (record) => record.fields['categoryId'] === 'category-0007',
    )) {
      repository.remove('items', item.id);
    }

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/workspace/categories');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    page.querySelector<HTMLButtonElement>(
      'button[aria-label="Delete Capsule"]',
    )?.click();
    fixture.detectChanges();
    const confirmation = page.querySelector('[aria-label="Confirm record deletion"]');
    expect(confirmation?.textContent).not.toContain('referenced by');
    Array.from(confirmation?.querySelectorAll<HTMLButtonElement>('button') ?? [])
      .find((button) => button.textContent?.trim() === 'Delete record')?.click();
    await new Promise((resolve) => setTimeout(resolve, 260));
    fixture.detectChanges();

    expect(page.querySelector('#record-category-0007')).toBeNull();
    expect(page.querySelector('[role="status"]')?.textContent).toContain(
      'Category has been deleted.',
    );
  });

  it('bulk-deletes multiple unreferenced records and clears their selection', async () => {
    const repository = TestBed.inject(MASTER_DATA_REPOSITORY);
    for (const item of repository.list('items').filter(
      (record) => ['category-0006', 'category-0007'].includes(
        String(record.fields['categoryId']),
      ),
    )) {
      repository.remove('items', item.id);
    }

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/workspace/categories');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    for (const label of ['Select Capsule', 'Select Topical']) {
      page.querySelector<HTMLInputElement>(`input[aria-label="${label}"]`)?.click();
    }
    fixture.detectChanges();
    Array.from(page.querySelectorAll<HTMLButtonElement>('button'))
      .find((button) => button.textContent?.trim() === 'Delete')?.click();
    fixture.detectChanges();
    const confirmation = page.querySelector('[aria-label="Confirm record deletion"]');
    expect(confirmation?.textContent).not.toContain('referenced by');
    Array.from(confirmation?.querySelectorAll<HTMLButtonElement>('button') ?? [])
      .find((button) => button.textContent?.trim() === 'Delete 2 categories')?.click();
    await new Promise((resolve) => setTimeout(resolve, 260));
    fixture.detectChanges();

    expect(page.querySelector('#record-category-0006')).toBeNull();
    expect(page.querySelector('#record-category-0007')).toBeNull();
    expect(page.querySelector('[role="status"]')?.textContent).toContain(
      '2 categories deleted.',
    );
    expect(page.textContent).not.toContain('2 selected');
  });
});
