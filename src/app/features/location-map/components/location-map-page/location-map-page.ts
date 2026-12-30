import { Component, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../../../core/services/auth-service/auth.service';
import { MASTER_DATA_REPOSITORY } from '../../../../core/services/master-data-store/master-data.store';
import { buildLocationMap, filterLocationMap } from '../../../../domain/location-map';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { LocationMapRoom } from '../location-map-room/location-map-room';

@Component({
  imports: [LocationMapRoom, PageHeader],
  selector: 'app-location-map-page',
  templateUrl: './location-map-page.html',
})
export class LocationMapPage {
  private readonly repository = inject(MASTER_DATA_REPOSITORY);
  private readonly auth = inject(AuthService);

  protected readonly showPlants = signal(true);
  protected readonly showPackages = signal(true);
  protected readonly query = signal('');
  protected readonly canReadLocations = computed(() =>
    this.auth.hasPermission('locations', 'Read'),
  );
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
