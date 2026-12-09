import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-data-toolbar',
  templateUrl: './data-toolbar.html',
})
export class DataToolbar {
  readonly recordCount = input.required<number>();
  readonly selectedCount = input(0);
  readonly entityLabel = input.required<string>();
  readonly query = input.required<string>();
  readonly queryChange = output<string>();

  protected onQueryInput(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.queryChange.emit(event.target.value);
    }
  }
}
