import { Component, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../auth/auth.service';
import { MASTER_DATA_REPOSITORY } from '../../data/master-data.store';
import { buildLocationMap, filterLocationMap } from '../../domain/location-map';
import { PageHeader } from '../../shared/page-header/page-header';
import { LocationMapRoom } from './location-map-room';

@Component({
  imports: [LocationMapRoom, PageHeader],
  selector: 'app-location-map-page',
  template: `
    <section class="grid gap-6" aria-labelledby="page-title">
      <app-page-header
        eyebrow="FACILITY"
        title="Location map"
        description="A top-down view of each location with the plants and packages it holds."
      />

      @if (!canReadLocations()) {
        <p class="rounded-lg bg-[#f1f7f2] p-4 text-sm text-[#35463b]">
          You do not have permission to view locations.
        </p>
      } @else {
        <label class="grid max-w-md gap-1">
          <span class="sr-only">Search locations, plants and packages</span>
          <input
            class="min-h-10 w-full rounded-lg border border-[#d6dfd8] bg-white px-3 py-2 text-sm text-[#25372b] placeholder:text-[#78867d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#78ad8a]"
            type="search"
            name="location-map-search"
            placeholder="Search locations, plants and packages"
            [value]="query()"
            (input)="onQueryInput($event)"
          />
        </label>

        <fieldset class="m-0 flex flex-wrap items-center gap-x-5 gap-y-2 border-0 p-0 text-sm text-[#35463b]">
          <legend class="sr-only">Map layers</legend>
          @if (canReadPlants()) {
            <label class="flex items-center gap-2 text-sm text-[#25372b]">
              <input type="checkbox" class="size-4 accent-[#245c3b]" [checked]="showPlants()" (change)="showPlants.set(!showPlants())" />
              Plants
            </label>
          }
          @if (canReadPackages()) {
            <label class="flex items-center gap-2 text-sm text-[#25372b]">
              <input type="checkbox" class="size-4 accent-[#245c3b]" [checked]="showPackages()" (change)="showPackages.set(!showPackages())" />
              Packages
            </label>
          }
        </fieldset>

        @if (map().length === 0) {
          <p class="text-sm text-[#5c6b62]">
            {{ query() ? 'No locations, plants or packages match your search.' : 'No locations to display.' }}
          </p>
        } @else {
          <div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
            @for (root of map(); track root.id) {
              <app-location-map-room [node]="root" [showPlants]="layerPlants()" [showPackages]="layerPackages()" />
            }
          </div>
        }
      }
    </section>
  `,
})
export class LocationMapPage {
  private readonly repository = inject(MASTER_DATA_REPOSITORY);
  private readonly auth = inject(AuthService);

  protected readonly showPlants = signal(true);
  protected readonly showPackages = signal(true);
  protected readonly query = signal('');
  protected readonly canReadLocations = computed(() => this.auth.hasPermission('locations', 'Read'));
  protected readonly canReadPlants = computed(() => this.auth.hasPermission('plants', 'Read'));
  protected readonly canReadPackages = computed(() => this.auth.hasPermission('packages', 'Read'));
  protected readonly layerPlants = computed(() => this.showPlants() && this.canReadPlants());
  protected readonly layerPackages = computed(() => this.showPackages() && this.canReadPackages());
  private readonly fullMap = computed(() => buildLocationMap(this.repository.snapshot()));

  protected onQueryInput(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }
  protected readonly map = computed(() =>
    filterLocationMap(this.fullMap(), this.query(), {
      plants: this.layerPlants(),
      packages: this.layerPackages(),
    }),
  );
}
