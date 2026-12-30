import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { appIcons } from '../../../app.icons';
import { Modal } from './modal';

describe('Modal', () => {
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
    TestBed.configureTestingModule({ imports: [Modal], providers: [provideIcons(appIcons)] });
  });

  afterEach(() => {
    vi.useRealTimers();
    if (showModal) Object.defineProperty(HTMLDialogElement.prototype, 'showModal', showModal);
    else Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
    if (close) Object.defineProperty(HTMLDialogElement.prototype, 'close', close);
    else Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
  });

  it('opens the dialog and emits closed after the exit animation fallback', async () => {
    const fixture = TestBed.createComponent(Modal);
    fixture.componentRef.setInput('title', 'Edit item');
    const closed = vi.fn();
    fixture.componentInstance.closed.subscribe(closed);
    fixture.detectChanges();
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const dialog = element.querySelector<HTMLDialogElement>('dialog')!;
    expect(dialog.open).toBe(true);
    expect(element.querySelector('#modal-title')?.textContent).toContain('Edit item');

    vi.useFakeTimers();
    element.querySelector<HTMLButtonElement>('button[aria-label="Close dialog"]')!.click();
    expect(closed).not.toHaveBeenCalled();
    vi.advanceTimersByTime(250);
    expect(dialog.open).toBe(false);
    expect(closed).toHaveBeenCalledOnce();
    fixture.destroy();
  });
});
