import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { appIcons } from '../../../../app.icons';
import { mockMasterData } from '../../../../data/mock-master-data';
import { isHarvestable } from '../../../../domain/harvest';
import { getEntityRecordLabel } from '../../../../domain/master-data';
import { HarvestDialog } from './harvest-dialog';

describe('HarvestDialog', () => {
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
      imports: [HarvestDialog],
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

  it('shows quantity validation instead of confirming an incomplete harvest', async () => {
    const plant = mockMasterData.plants[0];
    const fixture = TestBed.createComponent(HarvestDialog);
    fixture.componentRef.setInput('plants', [plant]);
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

    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')).not.toBeNull();
    expect(confirm).not.toHaveBeenCalled();
    fixture.destroy();
  });

  it('prefills references and submits searched choices for the correct harvest rows', async () => {
    const data = mockMasterData;
    const plants = data.plants.filter(isHarvestable).slice(0, 2);
    const item = data.items.find((record) => record.fields['itemName'] === 'Tincture - 30 ml')!;
    const location = data.locations.find(
      (record) => record.fields['locationName'] === 'Drying Room 1',
    )!;
    const fixture = TestBed.createComponent(HarvestDialog);
    fixture.componentRef.setInput('plants', plants);
    fixture.componentRef.setInput('references', []);
    fixture.componentRef.setInput('data', data);
    const confirm = vi.fn();
    fixture.componentInstance.confirm.subscribe(confirm);
    fixture.detectChanges();
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const initialLocation = data.locations.find(
      (record) => record.id === plants[0].fields['locationId'],
    )!;
    expect(element.querySelector('#harvest-location-0')?.textContent).toContain(
      getEntityRecordLabel('locations', initialLocation, data),
    );
    for (const [id, query, value] of [
      ['harvest-item', 'Tincture', item.id],
      ['harvest-location-1', 'Drying Room 1', location.id],
    ]) {
      element.querySelector<HTMLButtonElement>(`#${id}`)!.click();
      const search = element.querySelector<HTMLInputElement>(`#${id}-search`)!;
      search.value = query;
      search.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      const options = element.querySelectorAll(`#${id}-listbox [role="option"]`);
      expect(Array.from(options, (option) => option.getAttribute('data-value'))).toEqual([value]);
      search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      fixture.detectChanges();
    }

    for (const quantity of element.querySelectorAll<HTMLInputElement>('input[type="number"]')) {
      quantity.value = '10';
      quantity.dispatchEvent(new Event('input'));
    }
    element.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    fixture.detectChanges();
    element.querySelector('dialog')!.dispatchEvent(new Event('animationend'));

    expect(confirm).toHaveBeenCalledWith([
      expect.objectContaining({
        plantId: plants[0].id,
        itemId: item.id,
        locationId: initialLocation.id,
      }),
      expect.objectContaining({ plantId: plants[1].id, itemId: item.id, locationId: location.id }),
    ]);
  });
});
