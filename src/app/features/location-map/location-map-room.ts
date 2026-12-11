import { Component, computed, input } from '@angular/core';
import { LocationMapNode } from '../../domain/location-map';
import { LocationMapPackageCard } from './location-map-package-card';
import { LocationMapPlantCard } from './location-map-plant-card';
import { ReferenceLink } from '../../shared/reference-link/reference-link';

const levelShades = [
  'border-[#d6dfd8] bg-white',
  'border-[#b7cdbd] bg-[#eef5f0]',
  'border-[#9fbfa9] bg-[#dcebe1]',
  'border-[#86ad94] bg-[#c8ddd0]',
] as const;

@Component({
  imports: [LocationMapPackageCard, LocationMapPlantCard, ReferenceLink],
  selector: 'app-location-map-room',
  host: { class: 'block' },
  template: `
    <section
      class="flex h-full flex-col gap-3 rounded-xl border p-4"
      [class]="levelClasses()"
      [attr.aria-labelledby]="headingId()"
    >
      <header class="flex flex-wrap items-baseline justify-between gap-x-3">
        <h3 class="m-0 text-sm font-semibold text-[#2a3c30]" [id]="headingId()">
          <app-reference-link
            kind="locations"
            [recordId]="node().reference.recordId"
            [label]="node().reference.label"
            [preview]="node().reference.preview"
            [descriptionId]="'location-map-location-' + node().id"
          />
        </h3>
        <p class="m-0 text-xs text-[#53645a]">
          {{ node().type }}@if (node().inactive) { · Inactive }
        </p>
      </header>

      @if (visiblePlants().length > 0) {
        <ul class="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-1.5 p-0" [attr.aria-label]="node().name + ' plants'">
          @for (plant of visiblePlants(); track plant.id) {
            <li><app-location-map-plant-card [plant]="plant" /></li>
          }
        </ul>
      }

      @if (visiblePackages().length > 0) {
        <ul class="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-1.5 p-0" [attr.aria-label]="node().name + ' packages'">
          @for (pkg of visiblePackages(); track pkg.id) {
            <li><app-location-map-package-card [pkg]="pkg" /></li>
          }
        </ul>
      }

      @if (node().children.length > 0) {
        <div class="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-3">
          @for (child of node().children; track child.id) {
            <app-location-map-room [node]="child" [depth]="depth() + 1" [showPlants]="showPlants()" [showPackages]="showPackages()" />
          }
        </div>
      } @else if (visiblePlants().length === 0 && visiblePackages().length === 0) {
        <p class="m-0 text-xs text-[#53645a]">Empty</p>
      }
    </section>
  `,
})
export class LocationMapRoom {
  readonly node = input.required<LocationMapNode>();
  readonly depth = input(0);
  readonly showPlants = input(true);
  readonly showPackages = input(true);

  protected readonly headingId = computed(() => `location-map-${this.node().id}`);
  protected readonly levelClasses = computed(() => {
    const shade = levelShades[Math.min(this.depth(), levelShades.length - 1)];
    return `${shade} ${this.node().inactive ? 'border-dashed' : ''}`;
  });
  protected readonly visiblePlants = computed(() => (this.showPlants() ? this.node().plants : []));
  protected readonly visiblePackages = computed(() => (this.showPackages() ? this.node().packages : []));
}
