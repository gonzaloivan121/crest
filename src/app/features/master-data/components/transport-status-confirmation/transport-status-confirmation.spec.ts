import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { appIcons } from '../../../../app.icons';
import { transportStatuses } from '../../../../domain/master-data';
import { TransportStatusConfirmation } from './transport-status-confirmation';

describe('TransportStatusConfirmation', () => {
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
      imports: [TransportStatusConfirmation],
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

  it('explains the effect of starting transports and confirms the action', async () => {
    const fixture = TestBed.createComponent(TransportStatusConfirmation);
    fixture.componentRef.setInput('records', []);
    fixture.componentRef.setInput('status', transportStatuses.inProgress);
    const confirm = vi.fn();
    fixture.componentInstance.confirm.subscribe(confirm);
    fixture.detectChanges();
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('Confirm transport start');
    expect(element.textContent).toContain('Their packages will be placed On hold.');
    vi.useFakeTimers();
    Array.from(element.querySelectorAll('button'))
      .find((button) => button.textContent?.includes('Start transports'))!
      .click();
    vi.advanceTimersByTime(250);
    expect(confirm).toHaveBeenCalledOnce();
    fixture.destroy();
  });
});
