import { Component, input, output, viewChild } from '@angular/core';
import { RecordReferenceDetails } from '../../domain/master-data';
import { Modal } from '../modal/modal';
import { ReferenceLink } from '../reference-link/reference-link';

@Component({
  imports: [Modal, ReferenceLink],
  selector: 'app-delete-confirmation',
  templateUrl: './delete-confirmation.html',
})
export class DeleteConfirmation {
  readonly recordName = input.required<string>();
  readonly confirmLabel = input('Delete record');
  readonly references = input<readonly RecordReferenceDetails[]>([]);
  readonly confirm = output<void>();
  readonly cancel = output<void>();
  protected readonly modal = viewChild.required(Modal);
  private confirmed = false;

  protected requestConfirm(): void {
    if (this.references().length > 0 || this.modal().isClosing()) {
      return;
    }
    this.confirmed = true;
    this.modal().close();
  }

  protected onClosed(): void {
    if (this.confirmed) {
      this.confirm.emit();
    } else {
      this.cancel.emit();
    }
  }
}
