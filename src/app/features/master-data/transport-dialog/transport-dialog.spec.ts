import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { App } from '../../../app';
import { MASTER_DATA_REPOSITORY, MasterDataStore } from '../../../data/master-data.store';
import { packageStatuses, transportStatuses, validateTransport } from '../../../domain/master-data';
import { setupAppTest } from '../../../testing/app-test-setup';

const transportFields = {
  driverId: 'driver-0001',
  vehicleId: 'vehicle-0001',
  addressId: 'address-0001',
  estimatedDeparture: '2026-06-01T08:00:00.000Z',
  estimatedArrival: '2026-06-01T12:00:00.000Z',
};

describe('transport lifecycle', () => {
  it('moves packages to Transported only when the transport is completed', () => {
    const store = new MasterDataStore();
    const transport = store.create('transports', {
      ...transportFields,
      packageIds: 'package-0001',
      status: transportStatuses.scheduled,
    });
    const statusOf = () => store.list('packages').find((record) => record.id === 'package-0001')?.fields['status'];
    expect(statusOf()).toBe(packageStatuses.active);

    store.update('transports', transport.id, { ...transport.fields, status: transportStatuses.completed });
    expect(statusOf()).toBe(packageStatuses.transported);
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

  it('only appears for active packages and creates a scheduled transport', async () => {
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
      status: transportStatuses.scheduled,
    });
    expect(created?.fields['transportNumber']).toMatch(/^TRA-\d{4}-\d{4}$/);
    expect(repository.list('packages').find((record) => record.id === 'package-0001')?.fields['status'])
      .toBe(packageStatuses.active);
  });
});
