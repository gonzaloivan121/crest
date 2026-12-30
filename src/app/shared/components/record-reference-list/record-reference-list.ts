import { Component, input, output } from '@angular/core';
import { EntityKind, EntityReferencePreview } from '../../../domain/master-data';
import { ReferenceLink } from '../reference-link/reference-link';

export interface RecordReference {
  readonly id: string;
  readonly preview: EntityReferencePreview;
}

@Component({
  imports: [ReferenceLink],
  selector: 'app-record-reference-list',
  templateUrl: './record-reference-list.html',
})
export class RecordReferenceList {
  readonly kind = input.required<EntityKind>();
  readonly records = input.required<readonly RecordReference[]>();
  readonly idPrefix = input.required<string>();
  readonly label = input.required<string>();
  readonly navigated = output<void>();
}
