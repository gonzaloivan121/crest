import {
  afterNextRender,
  Component,
  computed,
  inject,
  Injector,
  input,
  output,
  signal,
} from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { EntityColumn } from '../../../../domain/master-data';
import { ColumnPreference, resolveColumns } from '../../services/settings-service/settings.service';

@Component({
  imports: [NgIcon],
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
  protected readonly visibleCount = computed(
    () => this.orderedColumns().filter((column) => column.visible).length,
  );
  protected readonly announcement = signal('');

  protected toggle(key: string): void {
    const columns = this.orderedColumns();
    const selected = columns.find((column) => column.key === key);
    if (!selected || (selected.visible && this.visibleCount() === 1)) return;
    this.columnsChange.emit(
      columns.map((column) => ({
        key: column.key,
        visible: column.key === key ? !column.visible : column.visible,
      })),
    );
  }

  protected move(index: number, offset: number, event: Event): void {
    const columns = this.orderedColumns().map(({ key, visible }) => ({ key, visible }));
    const target = index + offset;
    if (target < 0 || target >= columns.length) return;
    const button = event.currentTarget;
    const list = button instanceof HTMLButtonElement ? button.closest('ul') : null;
    const previousPositions = list ? this.columnPositions(list) : null;
    [columns[index], columns[target]] = [columns[target], columns[index]];
    this.announcement.set(
      `${this.orderedColumns()[index].label} moved to position ${target + 1} of ${columns.length}.`,
    );
    this.columnsChange.emit(columns);
    if (button instanceof HTMLButtonElement) {
      afterNextRender(
        () => {
          button.focus();
          if (list && previousPositions && !this.prefersReducedMotion(list)) {
            this.animateReorder(list, previousPositions);
          }
        },
        { injector: this.injector },
      );
    }
  }

  private columnPositions(list: HTMLUListElement): ReadonlyMap<string, number> {
    const positions = new Map<string, number>();
    for (const item of list.querySelectorAll<HTMLLIElement>(':scope > li[data-column-key]')) {
      const key = item.dataset['columnKey'];
      if (key) positions.set(key, item.getBoundingClientRect().top);
    }
    return positions;
  }

  private prefersReducedMotion(list: HTMLUListElement): boolean {
    return (
      list.closest('[data-reduce-motion]') !== null ||
      (list.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ??
        false)
    );
  }

  private animateReorder(
    list: HTMLUListElement,
    previousPositions: ReadonlyMap<string, number>,
  ): void {
    for (const item of list.querySelectorAll<HTMLLIElement>(':scope > li[data-column-key]')) {
      const key = item.dataset['columnKey'];
      const previousTop = key ? previousPositions.get(key) : undefined;
      if (previousTop === undefined) continue;

      const offset = previousTop - item.getBoundingClientRect().top;
      if (offset !== 0 && typeof item.animate === 'function') {
        item.animate([{ transform: `translateY(${offset}px)` }, { transform: 'translateY(0)' }], {
          duration: 180,
          easing: 'ease-out',
        });
      }
    }
  }
}
