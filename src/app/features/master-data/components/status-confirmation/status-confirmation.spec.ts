import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { appIcons } from '../../../../app.icons';
import { recordStatuses } from '../../../../domain/master-data';
import { StatusConfirmation } from './status-confirmation';

describe('StatusConfirmation', () => {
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
      imports: [StatusConfirmation],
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

  it('describes activation and warns when the current employee is excluded', async () => {
    const fixture = TestBed.createComponent(StatusConfirmation);
    fixture.componentRef.setInput('kind', 'employees');
    fixture.componentRef.setInput('status', recordStatuses.active);
    fixture.componentRef.setInput('records', []);
    fixture.componentRef.setInput('singularLabel', 'employee');
    fixture.componentRef.setInput('pluralLabel', 'employees');
    fixture.componentRef.setInput('skippedSelf', true);
    fixture.detectChanges();
    await fixture.whenStable();
    const text = (fixture.nativeElement as HTMLElement).textContent;

    expect(text).toContain('Activate 0 employees?');
    expect(text).toContain('Your own profile will not be deactivated.');
    fixture.destroy();
  });
});
