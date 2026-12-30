import { Component, input } from '@angular/core';
import { LocationMapPlant } from '../../../../domain/location-map';
import { ReferenceLink } from '../../../../shared/components/reference-link/reference-link';

@Component({
  imports: [ReferenceLink],
  selector: 'app-location-map-plant-card',
  host: {
    class:
      'grid gap-1 rounded-lg border border-[#d6dfd8] border-l-4 border-l-[#3d7050] bg-white px-3 py-2 text-xs text-[#34443a]',
  },
  templateUrl: './location-map-plant-card.html',
})
export class LocationMapPlantCard {
  readonly plant = input.required<LocationMapPlant>();
}
