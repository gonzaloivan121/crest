import { Component, input } from '@angular/core';
import {
  EntityKind,
  EntityReferenceData,
  EntityReferencePreview,
} from '../../../domain/master-data';
import { ReferenceLink } from '../reference-link/reference-link';

@Component({
  imports: [ReferenceLink],
  selector: 'app-workspace-table-reference-links',
  templateUrl: './workspace-table-reference-links.html',
})
export class WorkspaceTableReferenceLinks {
  readonly recordId = input.required<string>();
  readonly columnKey = input.required<string>();
  readonly references = input.required<
    readonly {
      readonly kind: EntityKind;
      readonly id: string;
      readonly preview: EntityReferencePreview;
    }[]
  >();
  readonly valueLabels = input.required<EntityReferenceData['labels']>();

  protected descriptionId(index: number): string {
    const baseId = `reference-preview-${this.recordId()}-${this.columnKey()}`;
    return index === 0 ? baseId : `${baseId}-${index}`;
  }
}
