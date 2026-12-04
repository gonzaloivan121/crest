import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RecordReference } from '../../domain/master-data';

@Component({
  imports: [RouterLink],
  selector: 'app-delete-confirmation',
  templateUrl: './delete-confirmation.html',
})
export class DeleteConfirmation {
  readonly recordName = input.required<string>();
  readonly references = input<readonly RecordReference[]>([]);
  readonly confirm = output<void>();
  readonly cancel = output<void>();
}
