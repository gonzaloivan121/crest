import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { appIcons } from '../../../../app.icons';
import { mockMasterData } from '../../../../data/mock-master-data';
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
});
