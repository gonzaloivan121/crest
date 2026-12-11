import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { vi } from 'vitest';
import { App } from '../../../app';
import { AuthService } from '../../../auth/auth.service';
import { MASTER_DATA_REPOSITORY, MasterDataStore } from '../../../data/master-data.store';
import {
  packageStatuses,
  transportStatuses,
  transportTypes,
  validateTransport,
} from '../../../domain/master-data';
import { setupAppTest } from '../../../testing/app-test-setup';

const transportFields = {
  driverId: 'driver-0001',
  vehicleId: 'vehicle-0001',
  addressId: 'address-0001',
  estimatedDeparture: '2026-06-01T08:00:00.000Z',
  estimatedArrival: '2026-06-01T12:00:00.000Z',
};

describe('transport lifecycle', () => {
  it('marks packages On hold when a transport starts and Transported when completed', () => {
    const store = new MasterDataStore();
    const transport = store.create('transports', {
      ...transportFields,
      packageIds: 'package-0001',
      status: transportStatuses.scheduled,
    });
    const statusOf = () => store.list('packages').find((record) => record.id === 'package-0001')?.fields['status'];
    expect(statusOf()).toBe(packageStatuses.transporting);

    const inProgress = store.update('transports', transport.id, { ...transport.fields, status: transportStatuses.inProgress });
    expect(statusOf()).toBe(packageStatuses.onHold);
    store.update('transports', transport.id, { ...inProgress.fields, status: transportStatuses.completed });
    expect(statusOf()).toBe(packageStatuses.transported);
  });

  it('returns cancelled packages to Active and puts removed packages On hold', () => {
    const store = new MasterDataStore();
    const transport = store.create('transports', {
      ...transportFields,
      packageIds: 'package-0001,package-0002',
      status: transportStatuses.scheduled,
    });
    const statusOf = (id: string) => store.list('packages').find((record) => record.id === id)?.fields['status'];
    const updated = store.update('transports', transport.id, { ...transport.fields, packageIds: 'package-0002' });
    expect(statusOf('package-0001')).toBe(packageStatuses.onHold);
    expect(statusOf('package-0002')).toBe(packageStatuses.transporting);
    store.update('transports', transport.id, { ...updated.fields, status: transportStatuses.cancelled });
    expect(statusOf('package-0002')).toBe(packageStatuses.active);
    expect(statusOf('package-0004')).toBe(packageStatuses.active);
    const replacement = store.create('transports', {
      ...transportFields, packageIds: 'package-0002', status: transportStatuses.scheduled,
    });
    expect(replacement.fields['status']).toBe(transportStatuses.scheduled);
  });

  it('only allows active packages that are not already in an open transport', () => {
    const store = new MasterDataStore();
    store.create('transports', { ...transportFields, packageIds: 'package-0001', status: transportStatuses.scheduled });
    const data = store.snapshot();
    const held = data.packages.find((record) => record.fields['status'] === packageStatuses.onHold);

    expect(validateTransport({ packageIds: String(held?.id) }, data)).toBe('Only active packages can be transported.');
    expect(validateTransport({ packageIds: 'package-0001' }, data))
      .toBe('A selected package is already part of another open transport.');
    expect(validateTransport({ estimatedDeparture: transportFields.estimatedArrival, estimatedArrival: transportFields.estimatedDeparture }, data))
      .toBe('The estimated arrival must be after the estimated departure.');
  });

  it('rejects a mixed-status batch without changing any transports or packages', () => {
    const store = new MasterDataStore();
    const first = store.create('transports', { ...transportFields, packageIds: 'package-0001', status: transportStatuses.inProgress });
    const second = store.create('transports', { ...transportFields, packageIds: 'package-0002', status: transportStatuses.scheduled });
    expect(() => store.transitionTransports([first.id, second.id], transportStatuses.completed)).toThrow();
    expect(store.list('transports').find((record) => record.id === first.id)?.fields['status']).toBe(transportStatuses.inProgress);
    expect(store.list('packages').find((record) => record.id === 'package-0001')?.fields['status']).toBe(packageStatuses.onHold);
  });

  it('does not partially commit when a later transport fails validation', () => {
    class TestStore extends MasterDataStore {
      invalidateArrival(id: string): void {
        this.data.update((data) => ({
          ...data,
          transports: data.transports.map((record) => record.id === id
            ? { ...record, fields: { ...record.fields, estimatedArrival: transportFields.estimatedDeparture } }
            : record),
        }));
      }
    }
    const store = new TestStore();
    const first = store.create('transports', { ...transportFields, packageIds: 'package-0001', status: transportStatuses.inProgress });
    const second = store.create('transports', { ...transportFields, packageIds: 'package-0002', status: transportStatuses.inProgress });
    store.invalidateArrival(second.id);
    const before = store.snapshot();
    expect(() => store.transitionTransports([first.id, second.id], transportStatuses.completed))
      .toThrow('The estimated arrival must be after the estimated departure.');
    expect(store.snapshot()).toBe(before);
  });
});

describe('Transport action', () => {
  setupAppTest();

  async function openPackages() {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/workspace/packages');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, compiled: fixture.nativeElement as HTMLElement };
  }

  function transportButton(compiled: HTMLElement): HTMLButtonElement | undefined {
    return Array.from(compiled.querySelectorAll('[role="toolbar"] button')).find(
      (button): button is HTMLButtonElement => button.textContent?.trim() === 'Transport',
    );
  }

  function setValue(element: Element | null | undefined, value: string, event: string): void {
    if (!(element instanceof HTMLInputElement || element instanceof HTMLSelectElement)) {
      throw new Error('Form control is missing.');
    }
    element.value = value;
    element.dispatchEvent(new Event(event, { bubbles: true }));
  }

  function clickDialogButton(dialog: HTMLDialogElement | null, label: string): asserts dialog is HTMLDialogElement {
    if (!dialog) throw new Error('Confirmation dialog is missing.');
    const button = Array.from(dialog.querySelectorAll('button'))
      .find((candidate) => candidate.textContent?.trim() === label);
    if (!button) throw new Error(`Confirmation button "${label}" is missing.`);
    button.click();
  }

  it('shows selected package previews inside the modal and respects nested read permissions', async () => {
    const auth = TestBed.inject(AuthService);
    const hasPermission = auth.hasPermission.bind(auth);
    vi.spyOn(auth, 'hasPermission').mockImplementation((kind, action) =>
      kind === 'items' && action === 'Read' ? false : hasPermission(kind, action),
    );
    const { fixture, compiled } = await openPackages();
    compiled.querySelector<HTMLInputElement>('#record-package-0001 input[type="checkbox"]')?.click();
    fixture.detectChanges();
    transportButton(compiled)?.click();
    fixture.detectChanges();

    const dialog = compiled.querySelector<HTMLDialogElement>('dialog');
    const link = dialog?.querySelector<HTMLAnchorElement>('a[href="/workspace/packages/package-0001"]');
    expect(link).toBeTruthy();
    const description = dialog?.querySelector(`#${link?.getAttribute('aria-describedby')}`);
    expect(description?.textContent).toContain('Status: Active');
    link?.focus();
    fixture.detectChanges();
    const preview = dialog?.querySelector<HTMLElement>(`#${link?.getAttribute('aria-controls')}`);
    expect(preview?.classList.contains('hidden')).toBe(false);
    expect(preview?.querySelector('a[href^="/workspace/items/"]')).toBeNull();

    preview?.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, clientX: 100, clientY: 100 }));
    preview?.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 100, clientY: 100 }));
    fixture.detectChanges();
    expect(dialog?.classList.contains('closing')).toBe(false);

    link?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(TestBed.inject(Router).url).toBe('/workspace/packages/package-0001');
    expect(compiled.querySelector('dialog')).toBeNull();
  });

  it('closes without creating a transport when viewing the already targeted package', async () => {
    const { fixture, compiled } = await openPackages();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/workspace/packages/package-0001');
    fixture.detectChanges();
    const repository = TestBed.inject(MASTER_DATA_REPOSITORY);
    const count = repository.list('transports').length;
    compiled.querySelector<HTMLInputElement>('#record-package-0001 input[type="checkbox"]')?.click();
    fixture.detectChanges();
    transportButton(compiled)?.click();
    fixture.detectChanges();
    compiled.querySelector<HTMLAnchorElement>('dialog a[href="/workspace/packages/package-0001"]')?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(compiled.querySelector('dialog')).toBeNull();
    expect(repository.list('transports')).toHaveLength(count);
  });

  it.each([true, false])('creates a scheduled transport and respects transport read permission: %s', async (readable) => {
    const auth = TestBed.inject(AuthService);
    const hasPermission = auth.hasPermission.bind(auth);
    vi.spyOn(auth, 'hasPermission').mockImplementation((kind, action) =>
      kind === 'transports' && action === 'Read' ? readable : hasPermission(kind, action),
    );
    const repository = TestBed.inject(MASTER_DATA_REPOSITORY);
    const held = repository.list('packages').find((record) => record.fields['status'] === packageStatuses.onHold);
    const { fixture, compiled } = await openPackages();
    const select = (id: string) => compiled.querySelector<HTMLInputElement>(`#record-${id} input[type="checkbox"]`)?.click();

    select(String(held?.id));
    fixture.detectChanges();
    expect(transportButton(compiled)).toBeUndefined();

    select(String(held?.id));
    select('package-0001');
    fixture.detectChanges();
    transportButton(compiled)?.click();
    fixture.detectChanges();

    const dialog = compiled.querySelector<HTMLDialogElement>('dialog');
    expect(dialog?.textContent).toContain('Transport 1 package');
    const submit = () => {
      dialog?.querySelector<HTMLFormElement>('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
      fixture.detectChanges();
    };
    submit();
    expect(dialog?.textContent).toContain('Select a driver.');
    expect(dialog?.textContent).toContain('Enter the estimated departure.');
    expect(dialog?.querySelector('#transport-price')).toBeNull();

    setValue(dialog?.querySelector('#transport-type'), transportTypes.wholesale, 'change');
    fixture.detectChanges();
    expect(dialog?.textContent).toContain('Calculated price');
    expect(dialog?.textContent).toContain('$8400.00');

    setValue(dialog?.querySelector('#transport-driverId'), 'driver-0001', 'change');
    setValue(dialog?.querySelector('#transport-vehicleId'), 'vehicle-0001', 'change');
    setValue(dialog?.querySelector('#transport-addressId'), 'address-0001', 'change');
    setValue(dialog?.querySelector('#transport-estimatedDeparture'), '2026-06-01T10:00', 'input');
    setValue(dialog?.querySelector('#transport-estimatedArrival'), '2026-06-01T09:00', 'input');
    fixture.detectChanges();
    submit();
    expect(dialog?.textContent).toContain('The estimated arrival must be after the estimated departure.');

    setValue(dialog?.querySelector('#transport-estimatedArrival'), '2026-06-01T14:00', 'input');
    fixture.detectChanges();
    submit();
    dialog?.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();

    const created = repository.list('transports').at(-1);
    expect(created?.fields).toMatchObject({
      packageIds: 'package-0001',
      driverId: 'driver-0001',
      type: transportTypes.wholesale,
      price: 8400,
      status: transportStatuses.scheduled,
    });
    expect(created?.fields['transportNumber']).toMatch(/^TRA-\d{4}-\d{4}$/);
    expect(repository.list('packages').find((record) => record.id === 'package-0001')?.fields['status'])
      .toBe(packageStatuses.transporting);
    const notice = compiled.querySelector('[role="status"]');
    expect(notice?.querySelector('strong')?.textContent).toBe(created?.fields['transportNumber']);
    const link = notice?.querySelector<HTMLAnchorElement>(`a[href="/workspace/transports/${created?.id}"]`);
    expect(!!link).toBe(readable);
    if (link) {
      link.click();
      await fixture.whenStable();
      fixture.detectChanges();
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(TestBed.inject(Router).url).toBe(`/workspace/transports/${created?.id}`);
      expect(compiled.querySelector(`#record-${created?.id}`)?.getAttribute('aria-current')).toBe('true');
      expect(document.activeElement?.id).toBe('page-title');
    }
  });

  it.each([
    { initial: transportStatuses.scheduled, action: 'Cancel', hiddenAction: 'Complete', result: transportStatuses.cancelled, packageStatus: packageStatuses.active },
    { initial: transportStatuses.inProgress, action: 'Cancel', hiddenAction: 'Start', result: transportStatuses.cancelled, packageStatus: packageStatuses.active },
    { initial: transportStatuses.inProgress, action: 'Complete', hiddenAction: 'Start', result: transportStatuses.completed, packageStatus: packageStatuses.transported },
  ])('offers $action only for the matching transport and updates its packages', async ({ initial, action, hiddenAction, result, packageStatus }) => {
    const repository = TestBed.inject(MASTER_DATA_REPOSITORY);
    const transport = repository.create('transports', {
      ...transportFields,
      packageIds: 'package-0001,package-0002',
      status: initial,
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl(`/workspace/transports/${transport.id}`);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const row = compiled.querySelector(`#record-${transport.id}`);
    const buttons = Array.from(row?.querySelectorAll('button') ?? []);
    const actionButton = buttons.find((button) => button.textContent?.trim() === action);
    expect(actionButton).toBeDefined();
    expect(buttons.some((button) => button.textContent?.trim() === hiddenAction)).toBe(false);
    actionButton?.click();
    fixture.detectChanges();

    expect(repository.list('transports').find((record) => record.id === transport.id)?.fields['status']).toBe(initial);
    let dialog = compiled.querySelector<HTMLDialogElement>('dialog');
    expect(dialog?.textContent).toContain(action === 'Complete' ? 'Confirm transport completion' : 'Confirm transport cancellation');
    if (action === 'Cancel') {
      expect(dialog?.textContent).toContain('Their packages will be marked Active.');
      clickDialogButton(dialog, 'Keep transports');
      dialog.dispatchEvent(new Event('animationend'));
      fixture.detectChanges();
      expect(repository.list('transports').find((record) => record.id === transport.id)?.fields['status']).toBe(initial);
      expect(repository.list('packages').find((record) => record.id === 'package-0001')?.fields['status'])
        .toBe(initial === transportStatuses.scheduled ? packageStatuses.transporting : packageStatuses.onHold);
      actionButton?.click();
      fixture.detectChanges();
      dialog = compiled.querySelector<HTMLDialogElement>('dialog');
    }
    clickDialogButton(dialog, `${action} transport`);
    dialog.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();

    expect(repository.list('transports').find((record) => record.id === transport.id)?.fields['status']).toBe(result);
    for (const id of ['package-0001', 'package-0002']) {
      expect(repository.list('packages').find((record) => record.id === id)?.fields['status']).toBe(packageStatus);
    }
    expect(Array.from(compiled.querySelectorAll(`#record-${transport.id} button`))
      .some((button) => button.textContent?.trim() === action)).toBe(false);
    expect(document.activeElement?.id).toBe('page-title');
    expect(compiled.querySelector('[role="status"]')?.textContent).toContain(result.toLowerCase());
  });

  it('starts a scheduled transport from its row action', async () => {
    const repository = TestBed.inject(MASTER_DATA_REPOSITORY);
    const transport = repository.create('transports', {
      ...transportFields,
      packageIds: 'package-0001',
      status: transportStatuses.scheduled,
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl(`/workspace/transports/${transport.id}`);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const row = compiled.querySelector(`#record-${transport.id}`);
    const startButton = Array.from(row?.querySelectorAll<HTMLButtonElement>('button') ?? [])
      .find((button) => button.textContent?.trim() === 'Start');
    expect(startButton).toBeDefined();
    startButton?.click();
    fixture.detectChanges();
    let dialog = compiled.querySelector<HTMLDialogElement>('dialog');
    expect(dialog?.textContent).toContain('Confirm transport start');
    expect(dialog?.textContent).toContain('Their packages will be placed On hold.');
    clickDialogButton(dialog, 'Keep scheduled');
    dialog?.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();
    expect(repository.list('transports').find((record) => record.id === transport.id)?.fields['status'])
      .toBe(transportStatuses.scheduled);

    startButton?.click();
    fixture.detectChanges();
    dialog = compiled.querySelector<HTMLDialogElement>('dialog');
    clickDialogButton(dialog, 'Start transport');
    dialog?.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();

    expect(repository.list('transports').find((record) => record.id === transport.id)?.fields['status'])
      .toBe(transportStatuses.inProgress);
    expect(repository.list('packages').find((record) => record.id === 'package-0001')?.fields['status'])
      .toBe(packageStatuses.onHold);
    expect(compiled.querySelector('[role="status"]')?.textContent).toContain('in progress');
  });

  it('starts a batch of scheduled transports and places their packages On hold', async () => {
    const repository = TestBed.inject(MASTER_DATA_REPOSITORY);
    const first = repository.create('transports', { ...transportFields, packageIds: 'package-0001', status: transportStatuses.scheduled });
    const second = repository.create('transports', { ...transportFields, packageIds: 'package-0002', status: transportStatuses.scheduled });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/workspace/transports');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    setValue(compiled.querySelector('select[aria-label="Rows per page"]'), 'all', 'change');
    fixture.detectChanges();
    for (const id of [first.id, second.id]) {
      const checkbox = compiled.querySelector<HTMLInputElement>(`#record-${id} input[type="checkbox"]`);
      if (!checkbox) throw new Error('Transport checkbox is missing.');
      checkbox.click();
      fixture.detectChanges();
    }

    const startButton = Array.from(compiled.querySelectorAll<HTMLButtonElement>('[data-batch-actions] button'))
      .find((button) => button.textContent?.trim() === 'Start');
    expect(startButton).toBeDefined();
    startButton?.click();
    fixture.detectChanges();
    let dialog = compiled.querySelector<HTMLDialogElement>('dialog');
    expect(dialog?.textContent).toContain('Start 2 transports');
    expect(dialog?.textContent).toContain('Their packages will be placed On hold.');
    clickDialogButton(dialog, 'Start transports');
    dialog?.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();

    for (const [transport, packageId] of [[first, 'package-0001'], [second, 'package-0002']] as const) {
      expect(repository.list('transports').find((record) => record.id === transport.id)?.fields['status'])
        .toBe(transportStatuses.inProgress);
      expect(repository.list('packages').find((record) => record.id === packageId)?.fields['status'])
        .toBe(packageStatuses.onHold);
    }
    expect(compiled.querySelector('[role="status"]')?.textContent).toContain('2 transports in progress');
  });

  it('cancels a mixed batch of scheduled and in-progress transports', async () => {
    const repository = TestBed.inject(MASTER_DATA_REPOSITORY);
    const scheduled = repository.create('transports', { ...transportFields, packageIds: 'package-0004', status: transportStatuses.scheduled });
    const inProgress = repository.create('transports', { ...transportFields, packageIds: 'package-0005', status: transportStatuses.inProgress });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/workspace/transports');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    setValue(compiled.querySelector('select[aria-label="Rows per page"]'), 'all', 'change');
    fixture.detectChanges();
    for (const id of [scheduled.id, inProgress.id]) {
      const checkbox = compiled.querySelector<HTMLInputElement>(`#record-${id} input[type="checkbox"]`);
      if (!checkbox) throw new Error('Transport checkbox is missing.');
      checkbox.click();
      fixture.detectChanges();
    }

    const cancelButton = Array.from(compiled.querySelectorAll<HTMLButtonElement>('[data-batch-actions] button'))
      .find((button) => button.textContent?.trim() === 'Cancel');
    expect(cancelButton).toBeDefined();
    cancelButton?.click();
    fixture.detectChanges();
    const dialog = compiled.querySelector<HTMLDialogElement>('dialog');
    expect(dialog?.textContent).toContain('Cancel 2 transports');
    clickDialogButton(dialog, 'Cancel transports');
    dialog?.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();

    for (const [transport, packageId] of [[scheduled, 'package-0004'], [inProgress, 'package-0005']] as const) {
      expect(repository.list('transports').find((record) => record.id === transport.id)?.fields['status'])
        .toBe(transportStatuses.cancelled);
      expect(repository.list('packages').find((record) => record.id === packageId)?.fields['status'])
        .toBe(packageStatuses.active);
    }
  });

  it('offers batch actions for eligible transport statuses and confirms completion', async () => {
    const repository = TestBed.inject(MASTER_DATA_REPOSITORY);
    const first = repository.create('transports', { ...transportFields, packageIds: 'package-0001', status: transportStatuses.inProgress });
    const second = repository.create('transports', { ...transportFields, packageIds: 'package-0002', status: transportStatuses.inProgress });
    const scheduled = repository.create('transports', { ...transportFields, packageIds: 'package-0004', status: transportStatuses.scheduled });
    const anotherScheduled = repository.create('transports', { ...transportFields, packageIds: 'package-0005', status: transportStatuses.scheduled });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/workspace/transports');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    setValue(compiled.querySelector('select[aria-label="Rows per page"]'), 'all', 'change');
    fixture.detectChanges();
    const select = (id: string) => {
      const checkbox = compiled.querySelector<HTMLInputElement>(`#record-${id} input[type="checkbox"]`);
      if (!checkbox) throw new Error('Transport checkbox is missing.');
      checkbox.click();
      fixture.detectChanges();
    };
    const batchButton = (label: string) => Array.from(compiled.querySelectorAll<HTMLButtonElement>('[data-batch-actions] button'))
      .find((button) => button.textContent?.trim() === label);
    select(first.id);
    select(second.id);
    expect(batchButton('Complete')).toBeDefined();
    expect(batchButton('Cancel')).toBeDefined();
    select(scheduled.id);
    expect(batchButton('Complete')).toBeUndefined();
    expect(batchButton('Cancel')).toBeDefined();
    select(scheduled.id);
    batchButton('Complete')?.click();
    fixture.detectChanges();
    let dialog = compiled.querySelector<HTMLDialogElement>('dialog');
    expect(dialog?.textContent).toContain('2 transports');
    expect(dialog?.querySelectorAll('app-record-reference-list > ul > li > app-reference-link')).toHaveLength(2);
    Array.from(dialog?.querySelectorAll('button') ?? []).find((button) => button.textContent?.trim() === 'Cancel')?.click();
    dialog?.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();
    expect(repository.list('transports').find((record) => record.id === first.id)?.fields['status']).toBe(transportStatuses.inProgress);

    batchButton('Complete')?.click();
    fixture.detectChanges();
    dialog = compiled.querySelector<HTMLDialogElement>('dialog');
    Array.from(dialog?.querySelectorAll('button') ?? []).find((button) => button.textContent?.trim() === 'Complete transports')?.click();
    dialog?.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();
    for (const [transport, packageId] of [[first, 'package-0001'], [second, 'package-0002']] as const) {
      expect(repository.list('transports').find((record) => record.id === transport.id)?.fields['status']).toBe(transportStatuses.completed);
      expect(repository.list('packages').find((record) => record.id === packageId)?.fields['status']).toBe(packageStatuses.transported);
    }
    select(scheduled.id);
    select(anotherScheduled.id);
    expect(batchButton('Complete')).toBeUndefined();
    expect(batchButton('Cancel')).toBeDefined();
    batchButton('Cancel')?.click();
    fixture.detectChanges();
    dialog = compiled.querySelector<HTMLDialogElement>('dialog');
    expect(dialog?.textContent?.replace(/\s+/g, ' ')).toContain('Cancel 2 transports');
    expect(dialog?.textContent).toContain('Their packages will be marked Active.');
    expect(repository.list('transports').find((record) => record.id === scheduled.id)?.fields['status']).toBe(transportStatuses.scheduled);
    Array.from(dialog?.querySelectorAll('button') ?? []).find((button) => button.textContent?.trim() === 'Keep transports')?.click();
    dialog?.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();
    expect(repository.list('packages').find((record) => record.id === 'package-0004')?.fields['status']).toBe(packageStatuses.transporting);
    batchButton('Cancel')?.click();
    fixture.detectChanges();
    dialog = compiled.querySelector<HTMLDialogElement>('dialog');
    Array.from(dialog?.querySelectorAll('button') ?? []).find((button) => button.textContent?.trim() === 'Cancel transports')?.click();
    dialog?.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();
    expect(repository.list('transports').find((record) => record.id === scheduled.id)?.fields['status']).toBe(transportStatuses.cancelled);
    expect(repository.list('packages').find((record) => record.id === 'package-0004')?.fields['status']).toBe(packageStatuses.active);
    expect(repository.list('transports').find((record) => record.id === anotherScheduled.id)?.fields['status']).toBe(transportStatuses.cancelled);
    expect(repository.list('packages').find((record) => record.id === 'package-0005')?.fields['status']).toBe(packageStatuses.active);
  });

  it.each([
    { initial: transportStatuses.inProgress, changed: transportStatuses.cancelled, action: 'Complete' },
    { initial: transportStatuses.scheduled, changed: transportStatuses.inProgress, action: 'Start' },
    { initial: transportStatuses.scheduled, changed: transportStatuses.completed, action: 'Cancel' },
  ])('does not $action a stale batch after confirmation', async ({ initial, changed, action }) => {
    const repository = TestBed.inject(MASTER_DATA_REPOSITORY);
    const first = repository.create('transports', { ...transportFields, packageIds: 'package-0001', status: initial });
    const second = repository.create('transports', { ...transportFields, packageIds: 'package-0002', status: initial });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/workspace/transports');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    setValue(compiled.querySelector('select[aria-label="Rows per page"]'), 'all', 'change');
    fixture.detectChanges();
    for (const id of [first.id, second.id]) {
      const checkbox = compiled.querySelector<HTMLInputElement>(`#record-${id} input[type="checkbox"]`);
      if (!checkbox) throw new Error('Transport checkbox is missing.');
      checkbox.click();
      fixture.detectChanges();
    }
    Array.from(compiled.querySelectorAll<HTMLButtonElement>('[data-batch-actions] button'))
      .find((button) => button.textContent?.trim() === action)?.click();
    fixture.detectChanges();
    const dialog = compiled.querySelector<HTMLDialogElement>('dialog');
    expect(dialog).not.toBeNull();
    repository.update('transports', second.id, { ...second.fields, status: changed });
    Array.from(dialog?.querySelectorAll('button') ?? [])
      .find((button) => button.textContent?.trim() === `${action} transports`)?.click();
    dialog?.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();
    expect(repository.list('transports').find((record) => record.id === first.id)?.fields['status']).toBe(initial);
    expect(repository.list('packages').find((record) => record.id === 'package-0001')?.fields['status'])
      .toBe(initial === transportStatuses.scheduled ? packageStatuses.transporting : packageStatuses.onHold);
    expect(compiled.querySelector('[role="status"]')?.textContent).toContain('status has changed');
  });
});
