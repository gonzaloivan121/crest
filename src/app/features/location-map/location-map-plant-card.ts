import { Component, input } from '@angular/core';
import { LocationMapPlant } from '../../domain/location-map';
import { ReferenceLink } from '../../shared/reference-link/reference-link';

@Component({
  imports: [ReferenceLink],
  selector: 'app-location-map-plant-card',
  host: {
    class: 'grid gap-1 rounded-lg border border-[#d6dfd8] border-l-4 border-l-[#3d7050] bg-white px-3 py-2 text-xs text-[#34443a]',
  },
  template: `
    <div class="flex items-center justify-between gap-2">
      <app-reference-link
        kind="plants"
        [recordId]="plant().plant.recordId"
        [label]="plant().plant.label"
        [preview]="plant().plant.preview"
        [descriptionId]="'location-map-plant-' + plant().id"
      />
      <span class="rounded-full bg-[#edf4ef] px-2 py-0.5 font-semibold text-[#2d6542]">{{ plant().status }}</span>
    </div>
    <div class="flex items-center justify-between gap-2">
      @if (plant().strain; as strain) {
        <app-reference-link
          kind="strains"
          [recordId]="strain.recordId"
          [label]="strain.label"
          [preview]="strain.preview"
          [descriptionId]="'location-map-plant-strain-' + plant().id"
        />
      } @else {
        <span>No strain</span>
      }
      <span>{{ plant().growthStage }}</span>
    </div>
  `,
})
export class LocationMapPlantCard {
  readonly plant = input.required<LocationMapPlant>();
}
