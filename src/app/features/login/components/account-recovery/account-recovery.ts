import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthCodePurpose, AuthService } from '../../../../core/services/auth-service/auth.service';
import { PasswordField } from '../../../../shared/components/password-field/password-field';

const copy = {
  reset: {
    title: 'Reset your password',
    intro: 'Enter your employee email to receive a one-time reset code.',
    request: 'Get reset code',
    codeLabel: 'Reset code',
    success: 'Password updated. Sign in with your new password.',
  },
  activation: {
    title: 'First-time sign in',
    intro: 'Enter your employee email to receive your log-in key, then choose a password.',
    request: 'Get log-in key',
    codeLabel: 'Log-in key',
    success: 'Password created. Sign in with your new password.',
  },
} as const;

const inputClass =
  'min-h-11 rounded-lg border border-[#d6dfd8] px-3 text-sm text-[#25372b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#538367]';

@Component({
  imports: [ReactiveFormsModule, PasswordField],
  selector: 'app-account-recovery',
  templateUrl: './account-recovery.html',
})
export class AccountRecovery {
  private readonly auth = inject(AuthService);
  readonly purpose = input.required<AuthCodePurpose>();
  readonly completed = output<string>();
  readonly cancelled = output<void>();
  protected readonly inputClass = inputClass;
  protected readonly text = computed(() => copy[this.purpose()]);
  protected readonly issuedCode = signal<string | null>(null);
  protected readonly errorMessage = signal('');
  protected readonly requestForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
  });
  protected readonly confirmForm = new FormGroup({
    code: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    confirmation: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  protected requestCode(): void {
    if (this.requestForm.invalid) return;
    const result = this.auth.requestCode(this.requestForm.controls.email.value, this.purpose());
    switch (result.status) {
      case 'issued':
        this.errorMessage.set('');
        this.issuedCode.set(result.code);
        return;
      case 'already-activated':
        this.errorMessage.set(
          'This account already has a password. Use "Forgot password?" instead.',
        );
        return;
      case 'unknown-employee':
        this.errorMessage.set('No active employee was found with that email.');
        return;
    }
  }

  protected restart(): void {
    this.issuedCode.set(null);
    this.errorMessage.set('');
    this.confirmForm.reset();
  }

  protected confirm(): void {
    if (this.confirmForm.invalid) return;
    const { code, password, confirmation } = this.confirmForm.getRawValue();
    const error = this.auth.completeWithCode(
      this.requestForm.controls.email.value,
      this.purpose(),
      code,
      password,
      confirmation,
    );
    if (error) {
      this.errorMessage.set(error);
      return;
    }
    this.completed.emit(this.text().success);
  }
}
