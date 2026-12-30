import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appIcons } from '../../../../app.icons';
import { AuthService } from '../../../../core/services/auth-service/auth.service';
import { AccountRecovery } from './account-recovery';

describe('AccountRecovery', () => {
  const requestCode = vi.fn();
  const completeWithCode = vi.fn();

  beforeEach(() => {
    requestCode.mockReset();
    completeWithCode.mockReset();
    TestBed.configureTestingModule({
      imports: [AccountRecovery],
      providers: [
        provideIcons(appIcons),
        { provide: AuthService, useValue: { requestCode, completeWithCode } },
      ],
    });
  });

  it('shows an error when the employee is unknown', () => {
    requestCode.mockReturnValue({ status: 'unknown-employee' });
    const fixture = TestBed.createComponent(AccountRecovery);
    fixture.componentRef.setInput('purpose', 'reset');
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const email = element.querySelector<HTMLInputElement>('#recovery-email')!;
    email.value = 'alex@example.com';
    email.dispatchEvent(new Event('input'));
    element
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(requestCode).toHaveBeenCalledWith('alex@example.com', 'reset');
    expect(element.querySelector('[role="alert"]')?.textContent).toContain('No active employee');
  });

  it('completes recovery after code and password submission', () => {
    requestCode.mockReturnValue({ status: 'issued', code: '123-456' });
    completeWithCode.mockReturnValue(null);
    const fixture = TestBed.createComponent(AccountRecovery);
    fixture.componentRef.setInput('purpose', 'activation');
    const completed = vi.fn();
    fixture.componentInstance.completed.subscribe(completed);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const email = element.querySelector<HTMLInputElement>('#recovery-email')!;
    email.value = 'alex@example.com';
    email.dispatchEvent(new Event('input'));
    element
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(element.querySelector('[role="status"]')?.textContent).toContain('123-456');

    for (const [id, value] of [
      ['recovery-code', '123-456'],
      ['recovery-password', 'NewPassword123'],
      ['recovery-confirmation', 'NewPassword123'],
    ]) {
      const field = element.querySelector<HTMLInputElement>(`#${id}`)!;
      field.value = value;
      field.dispatchEvent(new Event('input'));
    }
    element
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    expect(completeWithCode).toHaveBeenCalledWith(
      'alex@example.com',
      'activation',
      '123-456',
      'NewPassword123',
      'NewPassword123',
    );
    expect(completed).toHaveBeenCalledWith('Password created. Sign in with your new password.');
  });
});
