import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { appIcons } from '../../../../app.icons';
import { mockMasterData } from '../../../../data/mock-master-data';
import { getEntityRecordLabel, recordStatuses } from '../../../../domain/master-data';
import { TransportDialog } from './transport-dialog';

describe('TransportDialog', () => {
  const showModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal');
  const close = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close');

  beforeEach(() => {
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.setAttribute('open', '');
      },
    });
    Object.defineProperty(HTMLDialogElement.prototype, 'close', {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.removeAttribute('open');
      },
    });
    TestBed.configureTestingModule({
      imports: [TransportDialog],
      providers: [provideIcons(appIcons)],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    if (showModal) Object.defineProperty(HTMLDialogElement.prototype, 'showModal', showModal);
    else Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
    if (close) Object.defineProperty(HTMLDialogElement.prototype, 'close', close);
    else Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
  });

  it('requires driver, vehicle, address, and schedule before creating a transport', async () => {
    const fixture = TestBed.createComponent(TransportDialog);
    fixture.componentRef.setInput('packages', []);
    fixture.componentRef.setInput('references', []);
    fixture.componentRef.setInput('data', mockMasterData);
    const confirm = vi.fn();
    fixture.componentInstance.confirm.subscribe(confirm);
    fixture.detectChanges();
    await fixture.whenStable();

    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>('button[type="submit"]')!
      .click();
    fixture.detectChanges();

    expect(
      (fixture.nativeElement as HTMLElement).querySelectorAll('[aria-invalid="true"]').length,
    ).toBeGreaterThan(1);
    expect(confirm).not.toHaveBeenCalled();
    fixture.destroy();
  });

  it('submits searched references and prevents selecting an inactive driver', async () => {
    const [driver, otherDriver] = mockMasterData.drivers;
    const vehicle = mockMasterData.vehicles[0];
    const address = mockMasterData.addresses[0];
    const data = {
      ...mockMasterData,
      drivers: [
        driver,
        { ...otherDriver, fields: { ...otherDriver.fields, status: recordStatuses.inactive } },
      ],
    };
    const fixture = TestBed.createComponent(TransportDialog);
    fixture.componentRef.setInput('packages', [data.packages[0]]);
    fixture.componentRef.setInput('references', []);
    fixture.componentRef.setInput('data', data);
    const confirm = vi.fn();
    fixture.componentInstance.confirm.subscribe(confirm);
    fixture.detectChanges();
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const driverTrigger = element.querySelector<HTMLButtonElement>('#transport-driverId')!;
    driverTrigger.click();
    const inactive = element.querySelector<HTMLElement>(`[data-value="${otherDriver.id}"]`)!;
    expect(inactive.getAttribute('aria-disabled')).toBe('true');
    inactive.click();
    expect(driverTrigger.textContent).toContain('Select driver');

    for (const [key, kind, record] of [
      ['driverId', 'drivers', driver],
      ['vehicleId', 'vehicles', vehicle],
      ['addressId', 'addresses', address],
    ] as const) {
      const id = `transport-${key}`;
      if (key !== 'driverId') {
        element.querySelector<HTMLButtonElement>(`#${id}`)!.click();
      }
      const search = element.querySelector<HTMLInputElement>(`#${id}-search`)!;
      search.value = getEntityRecordLabel(kind, record, data);
      search.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      const options = element.querySelectorAll(`#${id}-listbox [role="option"]`);
      expect(Array.from(options, (option) => option.getAttribute('data-value'))).toEqual([
        record.id,
      ]);
      search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      fixture.detectChanges();
    }

    for (const [key, date] of [
      ['estimatedDeparture', '2026-07-01T09:00'],
      ['estimatedArrival', '2026-07-01T10:00'],
    ]) {
      const field = element.querySelector<HTMLInputElement>(`#transport-${key}`)!;
      field.value = date;
      field.dispatchEvent(new Event('input'));
    }
    element.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    fixture.detectChanges();
    element.querySelector('dialog')!.dispatchEvent(new Event('animationend'));

    expect(confirm).toHaveBeenCalledWith(
      expect.objectContaining({
        driverId: driver.id,
        vehicleId: vehicle.id,
        addressId: address.id,
      }),
    );
  });
});
