import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../../core/services/auth-service/auth.service';
import { MASTER_DATA_REPOSITORY } from '../../../../core/services/master-data-store/master-data.store';
import {
  EntityColumnFilter,
  EntityColumnFilters,
  EntityKind,
  entityDefinitions,
  entityKinds,
  entityLabels,
  getEntityColumnFilterDefinitions,
  getEntityReferenceData,
  getWorkspaceColumns,
  isColumnFilterActive,
  isEntityKind,
} from '../../../../domain/master-data';
import { ColumnFilter } from '../../../../shared/components/column-filter/column-filter';
import { DeleteConfirmation } from '../../../../shared/components/delete-confirmation/delete-confirmation';
import {
  FilterPreset,
  FilterPresetsService,
} from '../../services/filter-presets-service/filter-presets.service';
import { SettingsService } from '../../services/settings-service/settings.service';

@Component({
  selector: 'app-filter-presets',
  imports: [ColumnFilter, DeleteConfirmation],
  templateUrl: './filter-presets.html',
})
export class FilterPresets {
  protected readonly service = inject(FilterPresetsService);
  private readonly auth = inject(AuthService);
  private readonly repository = inject(MASTER_DATA_REPOSITORY);
  private readonly settings = inject(SettingsService);
  private readonly injector = inject(Injector);
  private readonly route = inject(ActivatedRoute);
  private readonly filterSection = viewChild.required<ElementRef<HTMLElement>>('filterSection');
  private readonly nameInput = viewChild<ElementRef<HTMLInputElement>>('nameInput');
  private readonly createButton = viewChild<ElementRef<HTMLButtonElement>>('createButton');
  protected readonly kinds = computed(() =>
    entityKinds.filter((kind) => this.auth.hasPermission(kind, 'Read')),
  );
  protected readonly labels = entityLabels;
  protected readonly presets = computed(() =>
    this.service.presets().filter((preset) => this.kinds().includes(preset.kind)),
  );
  protected readonly editing = signal(false);
  protected readonly deleteTarget = signal<FilterPreset | null>(null);
  protected readonly id = signal<string | null>(null);
  protected readonly kind = signal<EntityKind | null>(null);
  protected readonly name = signal('');
  protected readonly query = signal('');
  protected readonly filters = signal<EntityColumnFilters>({});
  protected readonly favorite = signal(false);
  protected readonly definitions = computed(() => {
    const kind = this.kind();
    if (!kind || !this.kinds().includes(kind)) return [];
    const definition = entityDefinitions[kind];
    const settings = this.settings.settings();
    const references = getEntityReferenceData(
      kind,
      definition,
      this.repository.snapshot(),
      undefined,
      settings.dateZone,
      settings.dateFormat,
    );
    return getEntityColumnFilterDefinitions(
      { ...definition, columns: getWorkspaceColumns(definition) },
      references,
    );
  });

  constructor() {
    afterNextRender(() => {
      if (this.route.snapshot.fragment === 'filters') this.filterSection().nativeElement.focus();
    });
  }

  protected start(preset?: FilterPreset): void {
    if (preset) {
      this.id.set(preset.id);
      this.kind.set(preset.kind);
      this.name.set(preset.name);
      this.query.set(preset.query);
      this.filters.set(preset.filters);
      this.favorite.set(preset.favorite);
    } else {
      this.id.set(null);
      this.kind.set(this.kinds()[0] ?? null);
      this.name.set('');
      this.query.set('');
      this.filters.set({});
      this.favorite.set(false);
    }
    this.editing.set(true);
    afterNextRender(() => this.nameInput()?.nativeElement.focus(), { injector: this.injector });
  }

  protected setKind(event: Event): void {
    if (
      event.target instanceof HTMLSelectElement &&
      isEntityKind(event.target.value) &&
      this.kinds().includes(event.target.value)
    ) {
      this.kind.set(event.target.value);
      this.filters.set({});
    }
  }

  protected setText(field: 'name' | 'query', event: Event): void {
    if (event.target instanceof HTMLInputElement) this[field].set(event.target.value);
  }

  protected setFilter(key: string, filter: EntityColumnFilter | null): void {
    const next = { ...this.filters() };
    if (filter && isColumnFilterActive(filter)) next[key] = filter;
    else delete next[key];
    this.filters.set(next);
  }

  protected save(): void {
    const kind = this.kind();
    if (!kind || !this.name().trim()) return;
    this.service.save({
      ...(this.id() ? { id: this.id() ?? undefined } : {}),
      kind,
      name: this.name(),
      query: this.query(),
      filters: this.filters(),
      favorite: this.favorite(),
    });
    this.closeEditor();
  }

  protected toggleFavorite(preset: FilterPreset): void {
    this.service.save({ ...preset, favorite: !preset.favorite });
  }

  protected remove(): void {
    const preset = this.deleteTarget();
    if (!preset) return;
    this.service.remove(preset.id);
    if (this.id() === preset.id) this.editing.set(false);
    this.deleteTarget.set(null);
    afterNextRender(() => this.createButton()?.nativeElement.focus(), { injector: this.injector });
  }

  protected closeEditor(): void {
    this.editing.set(false);
    afterNextRender(() => this.createButton()?.nativeElement.focus(), { injector: this.injector });
  }
}
