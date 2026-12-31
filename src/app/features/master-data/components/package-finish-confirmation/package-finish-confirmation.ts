import { Component, input, output, viewChild } from '@angular/core';
import { Modal } from '../../../../shared/components/modal/modal';
import {
  RecordReference,
  RecordReferenceList,
} from '../../../../shared/components/record-reference-list/record-reference-list';

@Component({
  imports: [Modal, RecordReferenceList],
  selector: 'app-package-finish-confirmation',
  template: `
    <app-modal title="Confirm package finish" (closed)="onClosed()">
      <p class="m-0 px-4 pt-4 text-sm text-[#405147]">
        @if (records().length === 1) {
          Finish package <strong>{{ records()[0].preview.label }}</strong>?
        } @else {
          Finish <strong>{{ records().length }} packages</strong>?
        }
        The finish date will be recorded.
      </p>
      <div class="p-4">
        <app-record-reference-list
          kind="packages"
          [records]="records()"
          idPrefix="finish-package"
          label="Packages to finish"
          (navigated)="cancel.emit()"
        />
      </div>
      <div class="flex justify-end gap-4 border-t border-[#e5eae6] p-4">
        <button
          class="min-h-10 cursor-pointer rounded-lg border border-[#d9e0db] bg-white px-4 py-2 text-sm font-semibold text-[#425348] hover:bg-[#f4f7f4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#78ad8a]"
          type="button"
          (click)="modal().close()"
        >
          Cancel
        </button>
        <button
          class="min-h-10 cursor-pointer rounded-lg bg-[#245c3b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#19482d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#78ad8a]"
          type="button"
          (click)="requestConfirm()"
        >
          {{ records().length === 1 ? 'Finish package' : 'Finish packages' }}
        </button>
      </div>
    </app-modal>
  `,
})
export class PackageFinishConfirmation {
  readonly records = input.required<readonly RecordReference[]>();
  readonly confirm = output<void>();
  readonly cancel = output<void>();
  protected readonly modal = viewChild.required(Modal);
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
