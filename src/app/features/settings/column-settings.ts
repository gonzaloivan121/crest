import { afterNextRender, Component, computed, inject, Injector, input, output, signal } from '@angular/core';
import { EntityColumn } from '../../domain/master-data';
import { ColumnPreference, resolveColumns } from './settings.service';

@Component({
  selector: 'app-column-settings',
  templateUrl: './column-settings.html',
})
export class ColumnSettings {
  private readonly injector = inject(Injector);
  readonly columns = input.required<readonly EntityColumn[]>();
  readonly preferences = input<readonly ColumnPreference[]>();
  readonly columnsChange = output<readonly ColumnPreference[]>();
  protected readonly orderedColumns = computed(() => {
    const labels = new Map(this.columns().map((column) => [column.key, column.label]));
    return resolveColumns(this.columns(), this.preferences()).map((column) => ({
      ...column,
      label: labels.get(column.key) ?? column.key,
    }));
  });
  protected readonly visibleCount = computed(() => this.orderedColumns().filter((column) => column.visible).length);
  protected readonly announcement = signal('');

  protected toggle(key: string): void {
    const columns = this.orderedColumns();
    const selected = columns.find((column) => column.key === key);
    if (!selected || (selected.visible && this.visibleCount() === 1)) return;
    this.columnsChange.emit(columns.map((column) => ({
      key: column.key,
      visible: column.key === key ? !column.visible : column.visible,
    })));
  }

  protected move(index: number, offset: number, event: Event): void {
    const columns = this.orderedColumns().map(({ key, visible }) => ({ key, visible }));
    const target = index + offset;
    if (target < 0 || target >= columns.length) return;
    [columns[index], columns[target]] = [columns[target], columns[index]];
    this.announcement.set(`${this.orderedColumns()[index].label} moved to position ${target + 1} of ${columns.length}.`);
    this.columnsChange.emit(columns);
    const button = event.currentTarget;
    if (button instanceof HTMLButtonElement) {
      afterNextRender(() => button.focus(), { injector: this.injector });
    }
  }
}
