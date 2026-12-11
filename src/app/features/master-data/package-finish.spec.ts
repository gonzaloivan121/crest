import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { vi } from 'vitest';
import { App } from '../../app';
import { AuthService } from '../../auth/auth.service';
import { MASTER_DATA_REPOSITORY, MasterDataStore } from '../../data/master-data.store';
import {
  entityDefinitions,
  fieldDisplayValue,
  getEntityColumnFilterDefinitions,
  getEntityReferenceData,
  isPackageFinishable,
  MasterDataRecord,
  packageStatuses,
} from '../../domain/master-data';
import { setupAppTest } from '../../testing/app-test-setup';

describe('package finishing', () => {
  it('only accepts zero quantity and a status other than Finished, Transporting or Transported', () => {
    const record = (quantity: number | string, status: string): MasterDataRecord =>
      ({ id: 'package-1', fields: { quantity, status } });
    expect(isPackageFinishable(record(0, packageStatuses.active))).toBe(true);
    expect(isPackageFinishable(record('0', packageStatuses.onHold))).toBe(true);
    for (const status of [packageStatuses.finished, packageStatuses.transporting, packageStatuses.transported]) {
      expect(isPackageFinishable(record(0, status))).toBe(false);
    }
    for (const quantity of [1, -1, '', ' ', 'invalid']) {
      expect(isPackageFinishable(record(quantity, packageStatuses.active))).toBe(false);
    }
  });

  it('finishes a batch atomically and preserves the generated finish date on subsequent edits', () => {
    const store = new MasterDataStore();
    const first = store.list('packages').find((record) => record.id === 'package-0001');
    const second = store.list('packages').find((record) => record.id === 'package-0002');
    if (!first || !second) throw new Error('Seed packages are missing.');
    store.update('packages', first.id, { ...first.fields, quantity: 0 });
    store.update('packages', second.id, { ...second.fields, quantity: 0, status: packageStatuses.onHold });
    const before = store.snapshot();
    expect(() => store.finishPackages([first.id, 'missing'])).toThrow();
    expect(store.snapshot()).toBe(before);

    store.finishPackages([first.id, second.id]);
    const finished = store.list('packages').filter((record) => [first.id, second.id].includes(record.id));
    expect(finished).toHaveLength(2);
    expect(finished.every((record) => record.fields['status'] === packageStatuses.finished)).toBe(true);
    const finishDate = finished[0].fields['finishDate'];
    expect(typeof finishDate).toBe('string');
    expect(Number.isNaN(Date.parse(String(finishDate)))).toBe(false);
    expect(finished[1].fields['finishDate']).toBe(finishDate);
    const { finishDate: _finishDate, ...editedFields } = finished[0].fields;
    expect(store.update('packages', first.id, editedFields).fields['finishDate']).toBe(finishDate);
  });

  it('enforces finish rules when packages are edited directly', () => {
    const store = new MasterDataStore();
    const record = store.list('packages').find((item) => item.id === 'package-0001');
    if (!record) throw new Error('Seed package is missing.');
    expect(() => store.update('packages', record.id, { ...record.fields, status: packageStatuses.finished }))
      .toThrow('Only packages with zero quantity can be finished.');
    const transporting = store.update('packages', record.id, {
      ...record.fields, quantity: 0, status: packageStatuses.transporting,
    });
    expect(() => store.update('packages', record.id, { ...transporting.fields, status: packageStatuses.finished }))
      .toThrow('Transporting or transported packages cannot be finished.');
    const transported = store.update('packages', record.id, { ...transporting.fields, status: packageStatuses.transported });
    expect(() => store.update('packages', record.id, { ...transported.fields, status: packageStatuses.finished }))
      .toThrow('Transporting or transported packages cannot be finished.');
  });

  it('exposes finish dates as date-filterable timestamps', () => {
    const data = new MasterDataStore().snapshot();
    const definition = entityDefinitions.packages;
    const filters = getEntityColumnFilterDefinitions(
      definition, getEntityReferenceData('packages', definition, data),
    );
    expect(filters.find((filter) => filter.key === 'finishDate')?.type).toBe('dateRange');
    const finished = data.packages.find((record) => record.fields['status'] === packageStatuses.finished);
    const active = data.packages.find((record) => record.fields['status'] === packageStatuses.active);
    if (!finished || !active) throw new Error('Seed packages are missing.');
    expect(finished.fields['finishDate']).toBeTruthy();
    expect(fieldDisplayValue(active, 'finishDate')).toBe('—');
  });
});

describe('package Finish actions', () => {
  setupAppTest();

  async function openPackages() {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/workspace/packages');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    const pageSize = page.querySelector<HTMLSelectElement>('select[aria-label="Rows per page"]');
    if (!pageSize) throw new Error('Page size control is missing.');
    pageSize.value = 'all';
    pageSize.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    return { fixture, page };
  }

  function button(container: ParentNode, label: string): HTMLButtonElement {
    const result = Array.from(container.querySelectorAll<HTMLButtonElement>('button'))
      .find((candidate) => candidate.textContent?.trim() === label);
    if (!result) throw new Error(`Button "${label}" is missing.`);
    return result;
  }

  function setEmptyPackage(id: string, status: string = packageStatuses.active): void {
    const repository = TestBed.inject(MASTER_DATA_REPOSITORY);
    const record = repository.list('packages').find((item) => item.id === id);
    if (!record) throw new Error('Seed package is missing.');
    repository.update('packages', id, { ...record.fields, quantity: 0, status });
  }

  it('confirms an eligible row action and displays its finish date', async () => {
    setEmptyPackage('package-0001', packageStatuses.onHold);
    const repository = TestBed.inject(MASTER_DATA_REPOSITORY);
    const { fixture, page } = await openPackages();
    const row = page.querySelector('#record-package-0001');
    if (!row) throw new Error('Package row is missing.');
    expect(row.querySelector('[aria-label^="Finish "]')).not.toBeNull();
    expect(page.querySelector('#record-package-0002 [aria-label^="Finish "]')).toBeNull();
    button(row, 'Finish').click();
    fixture.detectChanges();
    const dialog = page.querySelector<HTMLDialogElement>('dialog');
    if (!dialog) throw new Error('Confirmation dialog is missing.');
    expect(repository.list('packages').find((record) => record.id === 'package-0001')?.fields['status']).toBe(packageStatuses.onHold);
    button(dialog, 'Finish package').click();
    dialog.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();

    const finished = repository.list('packages').find((record) => record.id === 'package-0001');
    expect(finished?.fields['status']).toBe(packageStatuses.finished);
    expect(row.querySelector(`time[datetime="${finished?.fields['finishDate']}"]`)).not.toBeNull();
    expect(row.querySelector('[aria-label^="Finish "]')).toBeNull();
    expect(document.activeElement?.id).toBe('page-title');
  });

  it('finishes selected eligible packages only after confirmation', async () => {
    setEmptyPackage('package-0001');
    setEmptyPackage('package-0002', packageStatuses.onHold);
    const repository = TestBed.inject(MASTER_DATA_REPOSITORY);
    const { fixture, page } = await openPackages();
    const select = (id: string) => {
      const checkbox = page.querySelector<HTMLInputElement>(`#record-${id} input[type="checkbox"]`);
      if (!checkbox) throw new Error('Package selection control is missing.');
      checkbox.click();
      fixture.detectChanges();
    };
    const toolbar = page.querySelector('[data-batch-actions]');
    if (!toolbar) throw new Error('Batch toolbar is missing.');
    select('package-0001');
    select('package-0002');
    select('package-0004');
    expect(toolbar.textContent).not.toContain('Finish selected');
    select('package-0004');
    button(toolbar, 'Finish selected').click();
    fixture.detectChanges();
    let dialog = page.querySelector<HTMLDialogElement>('dialog');
    if (!dialog) throw new Error('Confirmation dialog is missing.');
    expect(dialog.textContent).toContain('2 packages');
    expect(dialog.querySelectorAll('app-record-reference-list > ul > li > app-reference-link')).toHaveLength(2);
    button(dialog, 'Cancel').click();
    dialog.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();
    expect(repository.list('packages').find((record) => record.id === 'package-0001')?.fields['status']).toBe(packageStatuses.active);
    button(toolbar, 'Finish selected').click();
    fixture.detectChanges();
    dialog = page.querySelector<HTMLDialogElement>('dialog');
    if (!dialog) throw new Error('Confirmation dialog is missing.');
    button(dialog, 'Finish packages').click();
    dialog.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();
    for (const id of ['package-0001', 'package-0002']) {
      const record = repository.list('packages').find((item) => item.id === id);
      expect(record?.fields['status']).toBe(packageStatuses.finished);
      expect(record?.fields['finishDate']).toBeTruthy();
    }
    expect(repository.list('packages').find((record) => record.id === 'package-0004')?.fields['status']).toBe(packageStatuses.active);
  });

  it('hides Finish actions without package Update permission', async () => {
    setEmptyPackage('package-0001');
    const auth = TestBed.inject(AuthService);
    const hasPermission = auth.hasPermission.bind(auth);
    vi.spyOn(auth, 'hasPermission').mockImplementation((kind, action) =>
      kind === 'packages' && action === 'Update' ? false : hasPermission(kind, action),
    );
    const { fixture, page } = await openPackages();
    expect(page.querySelector('#record-package-0001 [aria-label^="Finish "]')).toBeNull();
    page.querySelector<HTMLInputElement>('#record-package-0001 input[type="checkbox"]')?.click();
    fixture.detectChanges();
    expect(page.querySelector('[data-batch-actions]')?.textContent).not.toContain('Finish selected');
  });

  it('does not finish a batch if a package becomes ineligible before confirmation', async () => {
    setEmptyPackage('package-0001');
    setEmptyPackage('package-0002');
    const repository = TestBed.inject(MASTER_DATA_REPOSITORY);
    const { fixture, page } = await openPackages();
    for (const id of ['package-0001', 'package-0002']) {
      const checkbox = page.querySelector<HTMLInputElement>(`#record-${id} input[type="checkbox"]`);
      if (!checkbox) throw new Error('Package selection control is missing.');
      checkbox.click();
      fixture.detectChanges();
    }
    const toolbar = page.querySelector('[data-batch-actions]');
    if (!toolbar) throw new Error('Batch toolbar is missing.');
    button(toolbar, 'Finish selected').click();
    fixture.detectChanges();
    const dialog = page.querySelector<HTMLDialogElement>('dialog');
    if (!dialog) throw new Error('Confirmation dialog is missing.');
    const changed = repository.list('packages').find((record) => record.id === 'package-0002');
    if (!changed) throw new Error('Package is missing.');
    repository.update('packages', changed.id, { ...changed.fields, quantity: 1 });
    button(dialog, 'Finish packages').click();
    dialog.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();
    const first = repository.list('packages').find((record) => record.id === 'package-0001');
    expect(first?.fields['status']).toBe(packageStatuses.active);
    expect(first?.fields['finishDate']).toBeUndefined();
    expect(page.querySelector('[role="status"]')?.textContent).toContain('package details have changed');
  });
});
