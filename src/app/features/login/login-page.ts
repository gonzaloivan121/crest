import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthCodePurpose, AuthService, DEMO_LOGIN_PASSWORD } from '../../auth/auth.service';
import { AccountRecovery } from './account-recovery';

@Component({
  imports: [ReactiveFormsModule, AccountRecovery],
  selector: 'app-login-page',
  templateUrl: './login-page.html',
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly demoPassword = DEMO_LOGIN_PASSWORD;
  protected readonly errorMessage = signal('');
  protected readonly passwordVisible = signal(false);
  protected readonly recoveryPurpose = signal<AuthCodePurpose | null>(null);
  protected readonly notice = signal('');
  protected readonly form = new FormGroup({
    email: new FormControl('jordan.lee@example.test', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('CrestDemo2026!', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });

  protected async submit(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }

    const { email, password } = this.form.getRawValue();
    if (!this.auth.login(email, password)) {
      this.errorMessage.set('Email or password is incorrect, or this employee is inactive.');
      return;
    }

    this.errorMessage.set('');
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    const destination =
      returnUrl?.startsWith('/') && !returnUrl.startsWith('//') ? returnUrl : '/';
    await this.router.navigateByUrl(destination);
  }

  protected startRecovery(purpose: AuthCodePurpose): void {
    this.notice.set('');
    this.errorMessage.set('');
    this.recoveryPurpose.set(purpose);
  }

  protected finishRecovery(message: string | null): void {
    this.recoveryPurpose.set(null);
    this.notice.set(message ?? '');
    if (message) {
      this.form.controls.password.reset('');
    }
  }

  protected togglePasswordVisibility(): void {
    this.passwordVisible.set(!this.passwordVisible());
  }
}
