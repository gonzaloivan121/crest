import { Component, computed, input, output, viewChild } from '@angular/core';
import { transportStatuses } from '../../../../domain/master-data';
import { Modal } from '../../../../shared/components/modal/modal';
import {
  RecordReference,
  RecordReferenceList,
} from '../../../../shared/components/record-reference-list/record-reference-list';

@Component({
  imports: [Modal, RecordReferenceList],
  selector: 'app-transport-status-confirmation',
  templateUrl: './transport-status-confirmation.html',
})
export class TransportStatusConfirmation {
  readonly records = input.required<readonly RecordReference[]>();
  readonly status = input.required<
    | typeof transportStatuses.inProgress
    | typeof transportStatuses.completed
    | typeof transportStatuses.cancelled
  >();
  readonly confirm = output<void>();
  readonly cancel = output<void>();
  protected readonly modal = viewChild.required(Modal);
  protected readonly isStarting = computed(() => this.status() === transportStatuses.inProgress);
  protected readonly isCompletion = computed(() => this.status() === transportStatuses.completed);
  protected readonly actionName = computed(() =>
    this.isStarting() ? 'Start' : this.isCompletion() ? 'Complete' : 'Cancel',
  );
  protected readonly title = computed(() =>
    this.isStarting()
      ? 'Confirm transport start'
      : this.isCompletion()
        ? 'Confirm transport completion'
        : 'Confirm transport cancellation',
  );
  protected readonly packageMessage = computed(() =>
    this.isStarting()
      ? 'Their packages will be placed On hold.'
      : this.isCompletion()
        ? 'Their packages will be marked Transported.'
        : 'Their packages will be marked Active.',
  );
  protected readonly dismissLabel = computed(() =>
    this.isCompletion() ? 'Cancel' : this.isStarting() ? 'Keep scheduled' : 'Keep transports',
  );
  protected readonly confirmClass = computed(() =>
    !this.isCompletion() && !this.isStarting()
      ? 'bg-[#a33b35] hover:bg-[#862c27] focus-visible:outline-[#a23c39]'
      : 'bg-[#245c3b] hover:bg-[#19482d] focus-visible:outline-[#78ad8a]',
  );
  private confirmed = false;

  protected requestConfirm(): void {
    if (this.modal().isClosing()) return;
    this.confirmed = true;
    this.modal().close();
  }

  protected onClosed(): void {
    if (this.confirmed) this.confirm.emit();
    else this.cancel.emit();
  }
}
