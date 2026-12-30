import { Component, input, output, signal } from '@angular/core';
import { EntityReferenceOption } from '../../../domain/master-data';
import { OptionLabel } from '../option-label/option-label';
import { updateSelection } from '../../selection';

@Component({
  imports: [OptionLabel],
  selector: 'app-multi-reference-select',
  templateUrl: './multi-reference-select.html',
})
export class MultiReferenceSelect {
  readonly id = input.required<string>();
  readonly label = input.required<string>();
  readonly options = input<readonly EntityReferenceOption[]>([]);
  readonly selectedValues = input<readonly string[]>([]);
  readonly selectedValuesChange = output<readonly string[]>();

  protected readonly query = signal('');

  protected filteredOptions(): readonly EntityReferenceOption[] {
    const normalizedQuery = this.query().trim().toLocaleLowerCase();
    return normalizedQuery
      ? this.options().filter((option) =>
          option.label.toLocaleLowerCase().includes(normalizedQuery),
        )
      : this.options();
  }

  protected isSelected(value: string): boolean {
    return this.selectedValues().includes(value);
  }

  protected onSearch(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.query.set(event.target.value);
    }
  }

  protected onToggle(value: string, event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) {
      return;
    }

    this.selectedValuesChange.emit(
      updateSelection(this.selectedValues(), value, event.target.checked),
    );
  }
}
