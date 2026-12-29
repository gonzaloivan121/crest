import { Component, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';

@Component({
  imports: [ReactiveFormsModule, NgIcon],
  selector: 'app-password-field',
  templateUrl: './password-field.html',
})
export class PasswordField {
  readonly inputId = input.required<string>();
  readonly control = input.required<FormControl<string>>();
  readonly autocomplete = input('password');
  readonly describedBy = input('');
  protected readonly visible = signal(false);
}
