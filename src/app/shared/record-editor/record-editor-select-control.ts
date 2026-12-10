import { Component, input, output } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { EntityReferenceOption } from '../../domain/master-data';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-record-editor-select-control',
  templateUrl: './record-editor-select-control.html',
})
export class RecordEditorSelectControl {
  readonly id = input.required<string>();
  readonly control = input.required<FormControl<string>>();
  readonly required = input(false);
  readonly invalid = input(false);
  readonly errorId = input<string | null>(null);
  readonly placeholder = input('');
  readonly options = input<readonly EntityReferenceOption[]>([]);
  readonly showEmptyMessage = input(false);
  readonly emptyMessage = input('');
  readonly fieldChange = output<void>();
}
