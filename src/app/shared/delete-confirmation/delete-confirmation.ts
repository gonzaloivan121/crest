import { Component, input, output } from '@angular/core';
import { RecordReferenceDetails } from '../../domain/master-data';
import { ReferenceLink } from '../reference-link/reference-link';

@Component({
  imports: [ReferenceLink],
  selector: 'app-delete-confirmation',
  templateUrl: './delete-confirmation.html',
})
export class DeleteConfirmation {
  readonly recordName = input.required<string>();
  readonly references = input<readonly RecordReferenceDetails[]>([]);
  readonly confirm = output<void>();
  readonly cancel = output<void>();
}
