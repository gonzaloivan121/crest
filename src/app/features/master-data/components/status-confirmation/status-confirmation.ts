import { Component, computed, input, output, viewChild } from '@angular/core';
import { EntityKind, RecordStatus, recordStatuses } from '../../../../domain/master-data';
import { Modal } from '../../../../shared/components/modal/modal';
import {
  RecordReference,
  RecordReferenceList,
} from '../../../../shared/components/record-reference-list/record-reference-list';

@Component({
  imports: [Modal, RecordReferenceList],
  selector: 'app-status-confirmation',
  template: `
    <app-modal [title]="'Confirm ' + action().toLowerCase()" (closed)="onClosed()">
      <p class="text-sm text-[#405147] px-4 pt-4">
        {{ action() }}
        <strong
          >{{ records().length }}
          {{ records().length === 1 ? singularLabel() : pluralLabel() }}</strong
        >?
      </p>
      @if (skippedSelf()) {
        <p class="text-sm text-[#704b1f] px-4 mt-3">Your own profile will not be deactivated.</p>
      }
      <div class="p-4">
        <app-record-reference-list
          [kind]="kind()"
          [records]="records()"
          idPrefix="status-record"
          label="Records to update"
          (navigated)="cancel.emit()"
        />
      </div>
      <div class="p-4 flex justify-end gap-4 border-t border-[#e9edea]">
        <button
          class="cursor-pointer min-h-10 rounded-lg border border-[#d9e0db] bg-white px-4 py-2 text-sm font-semibold text-[#425348] hover:bg-[#f4f7f4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#78ad8a]"
          type="button"
          (click)="modal().close()"
        >
          Cancel
        </button>
        <button
          class="cursor-pointer min-h-10 rounded-lg bg-[#245c3b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#19482d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#78ad8a]"
          type="button"
          (click)="requestConfirm()"
        >
          {{ action() }} {{ records().length === 1 ? singularLabel() : pluralLabel() }}
        </button>
      </div>
    </app-modal>
  `,
})
export class StatusConfirmation {
  readonly kind = input.required<EntityKind>();
  readonly status = input.required<RecordStatus>();
  readonly singularLabel = input.required<string>();
  readonly pluralLabel = input.required<string>();
  readonly records = input.required<readonly RecordReference[]>();
  readonly skippedSelf = input(false);
  readonly confirm = output<void>();
  readonly cancel = output<void>();
  protected readonly modal = viewChild.required(Modal);
  protected readonly action = computed(() =>
    this.status() === recordStatuses.active ? 'Activate' : 'Deactivate',
  );
  private confirmed = false;

  protected requestConfirm(): void {
    if (this.modal().isClosing()) return;
    this.confirmed = true;
    this.modal().close();
  }

  protected onClosed(): void {
    (this.confirmed ? this.confirm : this.cancel).emit();
  }
}
