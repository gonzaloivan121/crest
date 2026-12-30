import { Component, input, output } from '@angular/core';
import { EntityReferenceOption } from '../../../domain/master-data';
import { MultiReferenceSelect } from '../multi-reference-select/multi-reference-select';

@Component({
  imports: [MultiReferenceSelect],
  selector: 'app-record-editor-reference-control',
  templateUrl: './record-editor-reference-control.html',
})
export class RecordEditorReferenceControl {
  readonly id = input.required<string>();
  readonly label = input.required<string>();
  readonly options = input<readonly EntityReferenceOption[]>([]);
  readonly selectedValues = input<readonly string[]>([]);
  readonly hasOptions = input(false);
  readonly emptyMessage = input('');
  readonly selectionChange = output<readonly string[]>();
}
