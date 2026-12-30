import { FormControl, Validators } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { beforeEach, describe, expect, it } from 'vitest';
import { appIcons } from '../../../app.icons';
import { PasswordField } from './password-field';

describe('PasswordField', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [PasswordField],
      providers: [provideIcons(appIcons)],
    });
  });

  it('toggles visibility and reflects form validation state', () => {
    const fixture = TestBed.createComponent(PasswordField);
    const control = new FormControl('', { nonNullable: true, validators: [Validators.required] });
    control.markAsTouched();
    fixture.componentRef.setInput('inputId', 'password');
    fixture.componentRef.setInput('control', control);
    fixture.componentRef.setInput('describedBy', 'password-help');
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const input = element.querySelector<HTMLInputElement>('#password')!;
    const toggle = element.querySelector<HTMLButtonElement>('button')!;

    expect(input.type).toBe('password');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe('password-help');
    toggle.click();
    fixture.detectChanges();
    expect(input.type).toBe('text');
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    input.value = 'valid';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(control.value).toBe('valid');
    expect(input.getAttribute('aria-invalid')).toBe('false');
  });
});
