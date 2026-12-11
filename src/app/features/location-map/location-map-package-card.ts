import { Component, input } from '@angular/core';
import { LocationMapPackage } from '../../domain/location-map';
import { ReferenceLink } from '../../shared/reference-link/reference-link';

@Component({
  imports: [ReferenceLink],
  selector: 'app-location-map-package-card',
  host: {
    class: 'grid gap-1 rounded-lg border border-[#d6dfd8] border-l-4 border-l-[#b8892b] bg-white px-3 py-2 text-xs text-[#34443a]',
  },
  template: `
    <div class="flex items-center justify-between gap-2">
      <app-reference-link
        kind="packages"
        [recordId]="pkg().package.recordId"
        [label]="pkg().package.label"
        [preview]="pkg().package.preview"
        [descriptionId]="'location-map-package-' + pkg().id"
      />
      <span class="rounded-full bg-[#edf4ef] px-2 py-0.5 font-semibold text-[#2d6542]">{{ pkg().status }}</span>
    </div>
    <div class="flex items-center justify-between gap-2">
      @if (pkg().item; as item) {
        <app-reference-link
          kind="items"
          [recordId]="item.recordId"
          [label]="item.label"
          [preview]="item.preview"
          [descriptionId]="'location-map-package-item-' + pkg().id"
        />
      } @else {
        <span>Unknown item</span>
      }
      <span class="shrink-0 font-semibold">{{ pkg().quantity }} {{ pkg().unit }}</span>
    </div>
  `,
})
export class LocationMapPackageCard {
  readonly pkg = input.required<LocationMapPackage>();
}
