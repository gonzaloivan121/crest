import { Component, input, output } from '@angular/core';
import { FormControl } from '@angular/forms';
import {
  EntityField,
  EntityReferenceOption,
} from '../../domain/master-data';
import { RecordEditorInputControl } from './record-editor-input-control';
import { RecordEditorReferenceControl } from './record-editor-reference-control';
import { RecordEditorSelectControl } from './record-editor-select-control';

@Component({
  imports: [
    RecordEditorInputControl,
    RecordEditorReferenceControl,
    RecordEditorSelectControl,
  ],
  selector: 'app-record-editor-field',
  templateUrl: './record-editor-field.html',
})
export class RecordEditorField {
  readonly field = input.required<EntityField>();
  readonly control = input.required<FormControl<string>>();
  readonly label = input.required<string>();
  readonly required = input.required<boolean>();
  readonly invalid = input.required<boolean>();
  readonly validationMessage = input.required<string>();
  readonly referenceField = input(false);
  readonly multipleReference = input(false);
  readonly selectField = input(false);
  readonly hasReferenceOptions = input(false);
  readonly referenceOptions = input<readonly EntityReferenceOption[]>([]);
  readonly selectedReferenceIds = input<readonly string[]>([]);
  readonly emptyMessage = input('');
  readonly isNew = input(false);
  readonly hasFormValidationError = input(false);
  readonly fieldChange = output<void>();
  readonly referenceSelectionChange = output<readonly string[]>();

  protected selectOptions(): readonly EntityReferenceOption[] {
    if (this.referenceField()) {
      return this.referenceOptions();
    }

    return (this.field().options ?? []).map((value) => ({
      value,
      label: this.field().optionLabels?.[value] ?? value,
    }));
  }

  protected selectPlaceholder(): string {
    const field = this.field();
    return field.placeholder ??
      (this.required() ? `Select ${this.label().toLowerCase()}` : `No ${this.label().toLowerCase()}`);
  }

  protected inputPlaceholder(): string {
    const field = this.field();
    return field.generated && this.isNew()
      ? 'Assigned automatically when saved'
      : field.placeholder ?? '';
  }

  protected inputAriaInvalid(): boolean {
    return this.invalid() ||
      Boolean(this.field().visibleWhen && this.hasFormValidationError());
  }

  protected inputDescribedBy(): string | null {
    if (this.invalid()) {
      return `error-${this.field().key}`;
    }
    return this.field().visibleWhen && this.hasFormValidationError()
      ? 'form-validation-error'
      : null;
  }
}
