import { Component, computed, input } from '@angular/core';
import { LocationMapNode } from '../../../../domain/location-map';
import { LocationMapPackageCard } from '../location-map-package-card/location-map-package-card';
import { LocationMapPlantCard } from '../location-map-plant-card/location-map-plant-card';
import { ReferenceLink } from '../../../../shared/components/reference-link/reference-link';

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
  templateUrl: './location-map-room.html',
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
  protected readonly visiblePackages = computed(() =>
    this.showPackages() ? this.node().packages : [],
  );
}
