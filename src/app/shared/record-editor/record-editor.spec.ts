import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { App } from '../../app';
import { MASTER_DATA_REPOSITORY } from '../../data/master-data.store';
import { setupAppTest } from '../../testing/app-test-setup';

describe('RecordEditor integration', () => {
  setupAppTest();

  it('prevents deactivating your own employee profile while allowing other edits', async () => {
    const repository = TestBed.inject(MASTER_DATA_REPOSITORY);
    const self = repository.list('employees').find((record) => record.id === 'employee-0001');
    if (!self) throw new Error('Signed-in employee is missing.');
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/workspace/employees');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    const edit = Array.from(page.querySelectorAll<HTMLButtonElement>('#record-employee-0001 button'))
      .find((button) => button.textContent?.trim() === 'Edit');
    if (!edit) throw new Error('Edit employee action is missing.');
    edit.click();
    fixture.detectChanges();
    const status = page.querySelector<HTMLSelectElement>('app-record-editor #field-status');
    if (!status) throw new Error('Employee status field is missing.');
    status.value = 'Inactive';
    status.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    page.querySelector<HTMLButtonElement>('app-record-editor button[type="submit"]')?.click();
    fixture.detectChanges();
    expect(page.querySelector('app-record-editor [role="alert"]')?.textContent)
      .toContain('You cannot deactivate your own profile');
    expect(repository.list('employees').find((record) => record.id === self.id)).toBe(self);
    status.value = 'Active';
    status.dispatchEvent(new Event('change', { bubbles: true }));
    const name = page.querySelector<HTMLInputElement>('app-record-editor #field-fullName');
    if (!name) throw new Error('Employee name field is missing.');
    name.value = 'Updated name';
    name.dispatchEvent(new Event('input', { bubbles: true }));
    page.querySelector<HTMLButtonElement>('app-record-editor button[type="submit"]')?.click();
    page.querySelector('app-record-editor dialog')?.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();
    expect(repository.list('employees').find((record) => record.id === self.id)?.fields)
      .toMatchObject({ status: 'Active', fullName: 'Updated name' });
  });

  it('does not offer the generated label field when adding or editing', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/workspace/plants');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    Array.from(compiled.querySelectorAll('button'))
      .find((button) => button.textContent?.includes('Add Plant'))?.click();
    fixture.detectChanges();
    expect(compiled.querySelector('#field-plantLabel')).toBeNull();
    expect(compiled.querySelector('#field-strainId')).not.toBeNull();
  });

  it('validates permission grants and assigns searchable access to roles', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/workspace/permissions');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(
      Array.from(compiled.querySelectorAll('thead th')).map((header) =>
        header.querySelector('button span')?.textContent?.trim(),
      ).filter(Boolean),
    ).toEqual(['Workspace', 'Action', 'Status', 'Created at', 'Updated at']);
    const timestamps = compiled.querySelectorAll('#record-permission-0001 time');
    expect(timestamps).toHaveLength(2);
    expect(timestamps[0].getAttribute('datetime')).toBe('2024-01-01T00:00:00.000Z');
    expect(timestamps[0].textContent?.trim()).not.toBe('');

    const rowsPerPage = compiled.querySelector<HTMLSelectElement>(
      'select[aria-label="Rows per page"]',
    );
    if (!rowsPerPage) {
      throw new Error('Permission table pagination control is missing.');
    }
    rowsPerPage.value = 'all';
    rowsPerPage.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();

    Array.from(compiled.querySelectorAll('button')).find(
      (button) => button.textContent?.includes('Add Permission'),
    )?.click();
    fixture.detectChanges();
    const permissionWorkspace = compiled.querySelector<HTMLSelectElement>('#field-entityKind');
    const permissionAction = compiled.querySelector<HTMLSelectElement>('#field-action');
    if (!permissionWorkspace || !permissionAction) {
      throw new Error('Permission editor fields are missing.');
    }
    permissionWorkspace.value = 'packages';
    permissionWorkspace.dispatchEvent(new Event('change', { bubbles: true }));
    permissionAction.value = 'Create';
    permissionAction.dispatchEvent(new Event('change', { bubbles: true }));
    compiled.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    fixture.detectChanges();
    expect(compiled.querySelector('[role="alert"]')?.textContent)
      .toContain('A Create permission for Packages already exists.');
    expect(compiled.querySelector('#record-permission-0061')).toBeNull();
    compiled.querySelector<HTMLButtonElement>(
      'app-record-editor button[type="button"]',
    )?.click();
    fixture.detectChanges();
    compiled.querySelector('app-record-editor dialog')?.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();

    await router.navigateByUrl('/workspace/roles');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const permissionLink = compiled.querySelector<HTMLAnchorElement>(
      '#record-role-0001 a[href="/workspace/permissions/permission-0001"]',
    );
    expect(permissionLink?.textContent?.trim()).toBe('Create Employees');
    permissionLink?.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
    fixture.detectChanges();
    const permissionPreviewId = permissionLink?.getAttribute('aria-controls');
    const permissionPreview = permissionPreviewId
      ? compiled.querySelector<HTMLElement>(`#${permissionPreviewId}`)
      : null;
    expect(permissionPreview?.textContent).toContain('Workspace');
    expect(permissionPreview?.textContent).not.toContain('permission-0001');
    expect(permissionPreview?.textContent).toContain('Create');

    Array.from(compiled.querySelectorAll('button')).find(
      (button) => button.textContent?.includes('Add Role'),
    )?.click();
    fixture.detectChanges();
    const roleName = compiled.querySelector<HTMLInputElement>('#field-roleName');
    const permissionSearch = compiled.querySelector<HTMLInputElement>(
      '#field-permissions-search',
    );
    if (!roleName || !permissionSearch) {
      throw new Error('Role editor fields are missing.');
    }
    roleName.value = 'Audit Reviewer';
    roleName.dispatchEvent(new Event('input', { bubbles: true }));
    permissionSearch.value = 'Create Packages';
    permissionSearch.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    const customPermissionCheckbox = compiled.querySelector<HTMLInputElement>(
      '[aria-label="Permissions options"] input[type="checkbox"]',
    );
    expect(customPermissionCheckbox?.parentElement?.textContent).toContain(
      'Create Packages',
    );
    customPermissionCheckbox?.click();
    compiled.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    fixture.detectChanges();
    expect(compiled.querySelector('[role="alert"]')?.textContent)
      .toContain('Read permission is required for Packages');

    permissionSearch.value = 'Read Packages';
    permissionSearch.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    const readPackagesCheckbox = compiled.querySelector<HTMLInputElement>(
      '[aria-label="Permissions options"] input[type="checkbox"]',
    );
    expect(readPackagesCheckbox?.parentElement?.textContent).toContain('Read Packages');
    readPackagesCheckbox?.click();
    compiled.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    fixture.detectChanges();
    compiled.querySelector('app-record-editor dialog')?.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();

    const createdRole = compiled.querySelector('#record-role-0008');
    expect(createdRole?.textContent).toContain('Audit Reviewer');
    expect(
      createdRole?.querySelector('a[href="/workspace/permissions/permission-0049"]')
        ?.textContent?.trim(),
    ).toBe('Create Packages');
  });

  it('shows and validates hybrid strain percentages', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/workspace/strains');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const addButton = Array.from(compiled.querySelectorAll('button')).find(
      (button) => button.textContent?.includes('Add Strain'),
    );
    addButton?.click();
    fixture.detectChanges();

    const species = compiled.querySelector<HTMLSelectElement>('#field-species');
    expect(species?.tagName).toBe('SELECT');
    expect(Array.from(species?.options ?? []).map((option) => option.value)).toEqual([
      '',
      'Sativa',
      'Indica',
      'Hybrid',
    ]);
    if (!species) {
      return;
    }

    species.value = 'Hybrid';
    species.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();

    const sativa = compiled.querySelector<HTMLInputElement>('#field-sativaPercentage');
    const indica = compiled.querySelector<HTMLInputElement>('#field-indicaPercentage');
    expect(sativa?.required).toBe(true);
    expect(indica?.required).toBe(true);
    expect(sativa?.min).toBe('0');
    expect(sativa?.max).toBe('100');

    const strainName = compiled.querySelector<HTMLInputElement>('#field-strainName');
    if (strainName) {
      strainName.value = 'Demo Hybrid';
      strainName.dispatchEvent(new Event('input', { bubbles: true }));
    }
    compiled.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    fixture.detectChanges();
    expect(compiled.textContent).toContain('Sativa % is required.');
    expect(compiled.textContent).toContain('Indica % is required.');

    if (!sativa || !indica) {
      return;
    }
    sativa.value = '70';
    sativa.dispatchEvent(new Event('input', { bubbles: true }));
    indica.value = '40';
    indica.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(compiled.textContent).toContain('Sativa and Indica percentages must add up to 100%.');

    sativa.value = '-1';
    sativa.dispatchEvent(new Event('input', { bubbles: true }));
    indica.value = '101';
    indica.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(compiled.textContent).toContain('Each percentage must be between 0 and 100.');

    sativa.value = '100';
    sativa.dispatchEvent(new Event('input', { bubbles: true }));
    indica.value = '0';
    indica.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(compiled.textContent).toContain(
      'Sativa is 100%; select Sativa in the Species dropdown instead of Hybrid.',
    );

    sativa.value = '0';
    sativa.dispatchEvent(new Event('input', { bubbles: true }));
    indica.value = '100';
    indica.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(compiled.textContent).toContain(
      'Indica is 100%; select Indica in the Species dropdown instead of Hybrid.',
    );

    sativa.value = '60';
    sativa.dispatchEvent(new Event('input', { bubbles: true }));
    indica.value = '40';
    indica.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(compiled.textContent).not.toContain('Each percentage must be between 0 and 100.');
    expect(compiled.textContent).not.toContain('Sativa and Indica percentages must add up to 100%.');

    species.value = 'Sativa';
    species.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    expect(compiled.querySelector('#field-sativaPercentage')).toBeNull();
    expect(compiled.querySelector('#field-indicaPercentage')).toBeNull();
  });

  it('filters the Tag record selector and requires a record for the selected type', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/workspace/tags');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const addButton = Array.from(compiled.querySelectorAll('button')).find(
      (button) => button.textContent?.includes('Add Tag'),
    );
    addButton?.click();
    fixture.detectChanges();

    const assignedTo = compiled.querySelector<HTMLSelectElement>('#field-assignedEntity');
    const assignedRecord = compiled.querySelector<HTMLSelectElement>('#field-assignedId');
    expect(assignedTo).not.toBeNull();
    expect(assignedRecord).not.toBeNull();

    if (!assignedTo || !assignedRecord) {
      return;
    }

    assignedTo.value = 'Plant';
    assignedTo.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();

    expect(compiled.querySelector('label[for="field-assignedId"]')?.textContent).toContain('Plant');
    expect(Array.from(assignedRecord.options).some((option) => option.value === 'plant-0001')).toBe(false);
    expect(Array.from(assignedRecord.options).some((option) => option.value === 'plant-0002')).toBe(true);
    expect(Array.from(assignedRecord.options).some((option) => option.value === 'package-0001')).toBe(false);

    assignedRecord.value = 'plant-0002';
    assignedRecord.dispatchEvent(new Event('change', { bubbles: true }));
    assignedTo.value = 'Package';
    assignedTo.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();

    expect(assignedRecord.value).toBe('');
    expect(compiled.querySelector('label[for="field-assignedId"]')?.textContent).toContain('Package');
    expect(Array.from(assignedRecord.options).some((option) => option.value === 'package-0001')).toBe(false);
    expect(Array.from(assignedRecord.options).some((option) => option.value === 'package-0002')).toBe(true);

    expect(compiled.querySelector('#field-tagId')).toBeNull();
    compiled.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    fixture.detectChanges();

    expect(compiled.textContent).toContain('Package is required.');
  });

  it('creates a tag with an automatically generated label', async () => {
    const repository = TestBed.inject(MASTER_DATA_REPOSITORY);
    const previous = repository.list('tags').at(-1);
    if (!previous) throw new Error('Seeded tags are missing.');
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/workspace/tags');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const pageSize = compiled.querySelector<HTMLSelectElement>('select[aria-label="Rows per page"]');
    if (!pageSize) throw new Error('Rows per page control is missing.');
    pageSize.value = 'all';
    pageSize.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    Array.from(compiled.querySelectorAll('button'))
      .find((button) => button.textContent?.includes('Add Tag'))?.click();
    fixture.detectChanges();
    expect(compiled.querySelector('#field-tagId')).toBeNull();
    compiled.querySelector<HTMLButtonElement>('app-record-editor button[type="submit"]')?.click();
    fixture.detectChanges();
    const dialog = compiled.querySelector<HTMLDialogElement>('app-record-editor dialog');
    if (!dialog) throw new Error('Tag editor is missing.');
    dialog.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();

    const created = repository.list('tags').at(-1);
    expect(created?.fields['tagId']).toMatch(/^TAG-\d{4}-\d{4}$/);
    expect(created?.fields['tagId']).not.toBe(previous.fields['tagId']);
    expect(compiled.textContent).toContain(String(created?.fields['tagId']));
  });

  it('shows the vehicle license plate in the Add Transport selector', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/workspace/transports');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(
      compiled.querySelector('#record-transport-0001 a[href="/workspace/vehicles/vehicle-0002"]')?.textContent?.trim(),
    ).toBe('Mercedes-Benz Sprinter (NJ V41-RST)');
    expect(
      compiled.querySelector('#record-transport-0001 a[href="/workspace/addresses/address-0002"]')?.textContent?.trim(),
    ).toBe('North Jersey Distribution');

    const addButton = Array.from(compiled.querySelectorAll('button')).find(
      (button) => button.textContent?.includes('Add Transport'),
    );
    addButton?.click();
    fixture.detectChanges();

    const vehicleOption = compiled.querySelector<HTMLOptionElement>(
      '#field-vehicleId option[value="vehicle-0001"]',
    );
    expect(vehicleOption?.textContent?.trim()).toBe('Ford Transit 250 (NJ T82-KLM)');
    const address = compiled.querySelector<HTMLSelectElement>('#field-addressId');
    expect(address?.required).toBe(true);
    expect(address?.querySelector('option[value="address-0001"]')?.textContent?.trim())
      .toBe('Garden State Cultivation');

    expect(compiled.querySelector('#field-transportNumber')).toBeNull();
    const driver = compiled.querySelector<HTMLSelectElement>('#field-driverId');
    const vehicle = compiled.querySelector<HTMLSelectElement>('#field-vehicleId');
    if (!driver || !vehicle || !address) throw new Error('Transport editor fields are missing.');
    for (const [select, value] of [[driver, 'driver-0001'], [vehicle, 'vehicle-0001'], [address, 'address-0002']] as const) {
      select.value = value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
    for (const [id, value] of [['#field-estimatedDeparture', '2026-06-01T08:00'], ['#field-estimatedArrival', '2026-06-01T12:00']] as const) {
      const input = compiled.querySelector<HTMLInputElement>(id);
      if (!input) throw new Error('Transport time input is missing.');
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    fixture.detectChanges();
    compiled.querySelector<HTMLButtonElement>('app-record-editor button[type="submit"]')?.click();
    fixture.detectChanges();
    const dialog = compiled.querySelector<HTMLDialogElement>('app-record-editor dialog');
    if (!dialog) throw new Error('Transport editor is missing.');
    dialog.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();
    const created = TestBed.inject(MASTER_DATA_REPOSITORY).list('transports').at(-1);
    expect(created?.fields['addressId']).toBe('address-0002');
    expect(created?.fields['transportNumber']).toMatch(/^TRA-\d{4}-\d{4}$/);
  });
});
