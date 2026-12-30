import { Component, computed, effect, input, output, viewChild } from '@angular/core';
import {
  FormControl,
  FormRecord,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { toDateTimeInput } from '../../../domain/date-time-input';
import {
  EntityDefinition,
  EntityField,
  EntityReferenceData,
  EntityReferenceOption,
  EntityValue,
  MasterDataSeed,
  MasterDataRecord,
  entityDefinitions,
  entityLabels,
  getEditableFields,
  normalizeFormValues,
  splitReferenceIds,
} from '../../../domain/master-data';
import { Modal } from '../modal/modal';
import { RecordEditorField } from '../record-editor-field/record-editor-field';

@Component({
  imports: [Modal, RecordEditorField, ReactiveFormsModule],
  selector: 'app-record-editor',
  templateUrl: './record-editor.html',
})
export class RecordEditor {
  readonly definition = input.required<EntityDefinition>();
  readonly record = input<MasterDataRecord | null>(null);
  readonly referenceOptions = input<Readonly<Record<string, readonly EntityReferenceOption[]>>>({});
  readonly referenceTargets = input<EntityReferenceData['targets']>({});
  readonly validationData = input<MasterDataSeed | null>(null);
  readonly save = output<Readonly<Record<string, EntityValue>>>();
  readonly cancel = output<void>();

  protected readonly fields = computed(() => getEditableFields(this.definition()));
  protected readonly form = new FormRecord<FormControl<string>>({});
  protected readonly modal = viewChild.required(Modal);
  private pendingSave: Readonly<Record<string, EntityValue>> | null = null;

  constructor() {
    effect(() => this.resetForm(this.definition(), this.record(), this.validationData()));
  }

  protected submit(): void {
    if (this.modal().isClosing()) {
      return;
    }
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }

    this.pendingSave = normalizeFormValues(this.definition(), this.form.getRawValue());
    this.modal().close();
  }

  protected onClosed(): void {
    if (this.pendingSave) {
      this.save.emit(this.pendingSave);
    } else {
      this.cancel.emit();
    }
  }

  protected isInvalid(field: EntityField): boolean {
    const control = this.form.controls[field.key];
    return control.invalid && control.touched;
  }

  protected isRequired(field: EntityField): boolean {
    return (
      field.required ??
      Boolean(this.getReferenceKind(field) || (field.visibleWhen && this.isFieldVisible(field)))
    );
  }

  protected isFieldVisible(field: EntityField): boolean {
    if (!field.visibleWhen) {
      return true;
    }
    return this.form.controls[field.visibleWhen.fieldKey]?.value === field.visibleWhen.value;
  }

  protected fieldLabel(field: EntityField): string {
    const referenceKind = this.getReferenceKind(field);
    if (!field.referenceKindField || !referenceKind) {
      return field.label;
    }
    return entityDefinitions[referenceKind].singularLabel;
  }

  protected validationMessage(field: EntityField): string {
    const control = this.form.controls[field.key];
    if (control.hasError('required')) {
      return `${this.fieldLabel(field)} is required.`;
    }
    if (control.hasError('email')) {
      return 'Enter a valid email address.';
    }
    if (control.hasError('min')) {
      return 'Enter a value of zero or greater.';
    }
    if (control.hasError('max')) {
      return `Enter a value no greater than ${field.max}.`;
    }
    if (control.hasError('pattern')) {
      return field.patternError ?? 'Enter a value in the required format.';
    }
    return 'Enter a valid value.';
  }

  protected formValidationError(): string | null {
    const error = this.form.getError('entityValidation');
    return typeof error === 'string' ? error : null;
  }

  protected hasReferenceOptions(field: EntityField): boolean {
    return this.availableReferenceOptions(field).length > 0;
  }

  protected availableReferenceOptions(field: EntityField): readonly EntityReferenceOption[] {
    const options = this.referenceOptions()[field.key] ?? [];
    if (!field.referenceKindField) {
      return options;
    }
    const referenceKind = this.getReferenceKind(field);
    if (!referenceKind) {
      return [];
    }
    const targets = this.referenceTargets()[field.key] ?? {};
    return options.filter((option) => targets[option.value] === referenceKind);
  }

  protected selectedReferenceIds(field: EntityField): readonly string[] {
    return splitReferenceIds(this.form.controls[field.key]?.value ?? '');
  }

  protected onReferenceSelectionChange(
    field: EntityField,
    selectedValues: readonly string[],
  ): void {
    const control = this.form.controls[field.key];
    control.setValue(selectedValues.join(','));
    control.markAsDirty();
    control.markAsTouched();
    control.updateValueAndValidity();
  }

  protected isReferenceField(field: EntityField): boolean {
    return Boolean(field.referenceKind || field.referenceKindField);
  }

  protected referenceEntityName(field: EntityField): string {
    const referenceKind = this.getReferenceKind(field);
    return referenceKind ? entityDefinitions[referenceKind].singularLabel.toLowerCase() : '';
  }

  protected referenceEmptyMessage(field: EntityField): string {
    const referenceKind = this.getReferenceKind(field);
    if (field.uniqueReference && referenceKind) {
      return `No unassigned ${entityLabels[referenceKind].toLowerCase()} are available. Add a new ${this.referenceEntityName(field)} or change an existing ${this.definition().singularLabel.toLowerCase()} assignment.`;
    }

    const referenceEntityName = this.referenceEntityName(field);
    return referenceEntityName
      ? `Add a ${referenceEntityName} before creating this record.`
      : 'Select an assignment type first.';
  }

  protected onFieldChange(changedField: EntityField): void {
    for (const field of this.fields()) {
      if (field.referenceKindField === changedField.key) {
        const control = this.form.controls[field.key];
        control.setValue('');
        this.updateDynamicReferenceValidators(field);
      }

      if (field.visibleWhen?.fieldKey === changedField.key) {
        if (!this.isFieldVisible(field)) {
          this.form.controls[field.key].setValue('');
        }
        this.updateConditionalFieldValidators(field);
      }
    }
  }

  private resetForm(
    definition: EntityDefinition,
    record: MasterDataRecord | null,
    validationData: MasterDataSeed | null,
  ): void {
    Object.keys(this.form.controls).forEach((key) => this.form.removeControl(key));
    for (const field of getEditableFields(definition)) {
      const currentValue = record?.fields[field.key];
      const initialValue =
        currentValue === undefined
          ? (field.defaultValue ?? field.options?.[0] ?? '')
          : field.type === 'datetime'
            ? toDateTimeInput(String(currentValue))
            : String(currentValue);
      this.form.addControl(
        field.key,
        new FormControl(initialValue, {
          nonNullable: true,
          validators: this.fieldValidators(field),
        }),
      );
    }
    for (const field of getEditableFields(definition)) {
      this.updateDynamicReferenceValidators(field);
      if (field.visibleWhen) {
        this.updateConditionalFieldValidators(field);
      }
    }
    this.form.setValidators(
      definition.validate
        ? () => {
            const message = definition.validate?.(
              this.form.getRawValue(),
              validationData ?? undefined,
              record?.id,
            );
            return message ? { entityValidation: message } : null;
          }
        : null,
    );
    this.form.updateValueAndValidity({ emitEvent: false });
    this.form.markAsPristine();
    this.form.markAsUntouched();
  }

  private fieldValidators(field: EntityField, conditionalRequired = false): ValidatorFn[] {
    const validators: ValidatorFn[] = [];
    if (
      field.required ||
      (conditionalRequired && field.visibleWhen && this.isFieldVisible(field))
    ) {
      validators.push(Validators.required);
    }
    if (field.type === 'email') {
      validators.push(Validators.email);
    }
    if (field.pattern) {
      validators.push(Validators.pattern(field.pattern));
    }
    if (field.type === 'number') {
      validators.push(Validators.min(0));
      if (field.max !== undefined) {
        validators.push(Validators.max(field.max));
      }
    }
    return validators;
  }

  private updateConditionalFieldValidators(field: EntityField): void {
    const control = this.form.controls[field.key];
    control.setValidators(this.fieldValidators(field, true));
    control.updateValueAndValidity({ emitEvent: false });
  }

  private updateDynamicReferenceValidators(field: EntityField): void {
    if (!field.referenceKindField) {
      return;
    }

    const control = this.form.controls[field.key];
    if (!control) {
      return;
    }
    const validators = this.fieldValidators(field);
    if (this.getReferenceKind(field)) {
      validators.push(Validators.required);
    }
    control.setValidators(validators);
    control.updateValueAndValidity({ emitEvent: false });
  }

  private getReferenceKind(field: EntityField): EntityField['referenceKind'] {
    if (field.referenceKind) {
      return field.referenceKind;
    }
    const selectedKind = field.referenceKindField
      ? this.form.controls[field.referenceKindField]?.value
      : undefined;
    return selectedKind ? field.referenceKindByValue?.[selectedKind] : undefined;
  }
}
