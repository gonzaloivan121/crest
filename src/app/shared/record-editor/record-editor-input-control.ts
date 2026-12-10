import { Component, input } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-record-editor-input-control',
  templateUrl: './record-editor-input-control.html',
})
export class RecordEditorInputControl {
  readonly id = input.required<string>();
  readonly type = input.required<string>();
  readonly control = input.required<FormControl<string>>();
  readonly placeholder = input('');
  readonly required = input(false);
  readonly readOnly = input(false);
  readonly pattern = input<string | null>(null);
  readonly min = input<number | null>(null);
  readonly max = input<number | null>(null);
  readonly step = input<number | 'any' | null>(null);
  readonly ariaInvalid = input(false);
  readonly describedBy = input<string | null>(null);
  readonly generatedNote = input(false);
}
