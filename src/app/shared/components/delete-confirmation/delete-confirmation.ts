import { Component, input, output, viewChild } from '@angular/core';
import { EntityKind, RecordReferenceDetails } from '../../../domain/master-data';
import { Modal } from '../modal/modal';
import { ReferenceLink } from '../reference-link/reference-link';
import {
  RecordReference,
  RecordReferenceList,
} from '../record-reference-list/record-reference-list';

@Component({
  imports: [Modal, ReferenceLink, RecordReferenceList],
  selector: 'app-delete-confirmation',
  templateUrl: './delete-confirmation.html',
})
export class DeleteConfirmation {
  readonly recordName = input.required<string>();
  readonly title = input('Confirm record deletion');
  readonly recordKind = input<EntityKind | null>(null);
  readonly records = input<readonly RecordReference[]>([]);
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
