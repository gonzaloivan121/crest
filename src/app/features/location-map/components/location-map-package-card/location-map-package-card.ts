import { Component, input } from '@angular/core';
import { LocationMapPackage } from '../../../../domain/location-map';
import { ReferenceLink } from '../../../../shared/components/reference-link/reference-link';

@Component({
  imports: [ReferenceLink],
  selector: 'app-location-map-package-card',
  host: {
    class:
      'grid gap-1 rounded-lg border border-[#d6dfd8] border-l-4 border-l-[#b8892b] bg-white px-3 py-2 text-xs text-[#34443a]',
  },
  templateUrl: './location-map-package-card.html',
})
export class LocationMapPackageCard {
  readonly pkg = input.required<LocationMapPackage>();
}
