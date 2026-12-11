import { Component, computed, input, output, viewChild } from '@angular/core';
import { transportStatuses } from '../../../domain/master-data';
import { Modal } from '../../../shared/modal/modal';
import { RecordReference, RecordReferenceList } from '../../../shared/reference-link/record-reference-list';

@Component({
  imports: [Modal, RecordReferenceList],
  selector: 'app-transport-status-confirmation',
  template: `
    <app-modal [title]="title()" (closed)="onClosed()">
      <p class="m-0 text-sm text-[#405147]">
        {{ actionName() }}
        @if (records().length === 1) {
          transport <strong>{{ records()[0].preview.label }}</strong>?
        } @else {
          <strong>{{ records().length }} transports</strong>?
        }
        {{ packageMessage() }}
      </p>
      <div class="mt-4">
        <app-record-reference-list kind="transports" [records]="records()" idPrefix="confirm-transport" label="Transports to update" (navigated)="cancel.emit()" />
      </div>
      <div class="mt-4 flex justify-end gap-4">
        <button
          class="cursor-pointer min-h-10 rounded-lg border border-[#d9e0db] bg-white px-4 py-2 text-sm font-semibold text-[#425348] hover:bg-[#f4f7f4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#78ad8a]"
          type="button" (click)="modal().close()"
        >{{ dismissLabel() }}</button>
        <button
          class="cursor-pointer min-h-10 rounded-lg px-4 py-2 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2"
          [class]="confirmClass()"
          type="button" (click)="requestConfirm()"
        >{{ actionName() }} {{ records().length === 1 ? 'transport' : 'transports' }}</button>
      </div>
    </app-modal>
  `,
})
export class TransportStatusConfirmation {
  readonly records = input.required<readonly RecordReference[]>();
  readonly status = input.required<typeof transportStatuses.inProgress | typeof transportStatuses.completed | typeof transportStatuses.cancelled>();
  readonly confirm = output<void>();
  readonly cancel = output<void>();
  protected readonly modal = viewChild.required(Modal);
  protected readonly isStarting = computed(() => this.status() === transportStatuses.inProgress);
  protected readonly isCompletion = computed(() => this.status() === transportStatuses.completed);
  protected readonly actionName = computed(() => this.isStarting() ? 'Start' : this.isCompletion() ? 'Complete' : 'Cancel');
  protected readonly title = computed(() =>
    this.isStarting() ? 'Confirm transport start' : this.isCompletion() ? 'Confirm transport completion' : 'Confirm transport cancellation',
  );
  protected readonly packageMessage = computed(() =>
    this.isStarting() ? 'Their packages will be placed On hold.'
      : this.isCompletion() ? 'Their packages will be marked Transported.' : 'Their packages will be marked Active.',
  );
  protected readonly dismissLabel = computed(() => this.isCompletion() ? 'Cancel' : this.isStarting() ? 'Keep scheduled' : 'Keep transports');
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
