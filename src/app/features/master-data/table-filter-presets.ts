import { Component, computed, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EntityColumnFilters, EntityKind } from '../../domain/master-data';
import { FilterPreset, FilterPresetsService } from '../settings/filter-presets.service';

@Component({
  selector: 'app-table-filter-presets',
  imports: [RouterLink],
  templateUrl: './table-filter-presets.html',
})
export class TableFilterPresets {
  readonly kind = input.required<EntityKind>();
  readonly query = input.required<string>();
  readonly filters = input.required<EntityColumnFilters>();
  readonly apply = output<FilterPreset>();
  private readonly service = inject(FilterPresetsService);
  protected readonly name = signal('');
  protected readonly selectedId = signal('');
  protected readonly message = signal<{ readonly action: 'Saved' | 'Applied'; readonly name: string } | null>(null);
  protected readonly presets = computed(() => this.service.presets()
    .filter((preset) => preset.kind === this.kind())
    .sort((a, b) => Number(b.favorite) - Number(a.favorite) || a.name.localeCompare(b.name)));
  protected readonly selectedPreset = computed(() => this.presets().find((item) => item.id === this.selectedId()));

  protected select(event: Event): void {
    if (event.target instanceof HTMLSelectElement) this.selectedId.set(event.target.value);
  }

  protected applySelected(): void {
    const preset = this.selectedPreset();
    if (preset) {
      this.apply.emit(preset);
      this.message.set({ action: 'Applied', name: preset.name });
    }
  }

  protected setName(event: Event): void {
    if (event.target instanceof HTMLInputElement) this.name.set(event.target.value);
  }

  protected save(): void {
    const name = this.name().trim();
    if (!name) return;
    this.service.save({ name, kind: this.kind(), query: this.query(), filters: this.filters(), favorite: false });
    this.name.set('');
    this.message.set({ action: 'Saved', name });
  }
}
