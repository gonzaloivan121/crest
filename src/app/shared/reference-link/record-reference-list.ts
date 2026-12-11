import { Component, input, output } from '@angular/core';
import { EntityKind, EntityReferencePreview } from '../../domain/master-data';
import { ReferenceLink } from './reference-link';

export interface RecordReference {
  readonly id: string;
  readonly preview: EntityReferencePreview;
}

@Component({
  imports: [ReferenceLink],
  selector: 'app-record-reference-list',
  template: `
    <ul class="m-0 flex max-h-32 list-none flex-wrap gap-2 overflow-y-auto p-0" [attr.aria-label]="label()">
      @for (record of records(); track record.id) {
        <li class="rounded-full bg-[#e1efe5] px-3 py-1 text-xs">
          <app-reference-link
            [kind]="kind()"
            [recordId]="record.id"
            [label]="record.preview.label"
            [preview]="record.preview"
            [descriptionId]="idPrefix() + '-' + record.id"
            (navigated)="navigated.emit()"
          />
        </li>
      }
    </ul>
  `,
})
export class RecordReferenceList {
  readonly kind = input.required<EntityKind>();
  readonly records = input.required<readonly RecordReference[]>();
  readonly idPrefix = input.required<string>();
  readonly label = input.required<string>();
  readonly navigated = output<void>();
}
