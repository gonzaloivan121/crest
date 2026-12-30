import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../../../core/services/auth-service/auth.service';
import { MASTER_DATA_REPOSITORY } from '../../../../core/services/master-data-store/master-data.store';
import { mockMasterData } from '../../../../data/mock-master-data';
import { LocationMapPage } from './location-map-page';

describe('LocationMapPage', () => {
  let permissions: Set<string>;

  beforeEach(() => {
    permissions = new Set(['locations', 'plants', 'packages']);
    const data = {
      ...mockMasterData,
      locations: [{ id: 'room-1', fields: { locationName: 'Room One', locationType: 'Room' } }],
      plants: [{ id: 'plant-1', fields: { plantLabel: 'Plant One', locationId: 'room-1' } }],
      packages: [
        { id: 'package-1', fields: { packageLabel: 'Package One', locationId: 'room-1' } },
      ],
      strains: [],
      items: [],
    };
    TestBed.configureTestingModule({
      imports: [LocationMapPage],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: { hasPermission: vi.fn((kind: string) => permissions.has(kind)) },
        },
        { provide: MASTER_DATA_REPOSITORY, useValue: { snapshot: vi.fn(() => data) } },
      ],
    });
  });

  it('hides the map and controls when locations cannot be read', () => {
    permissions.delete('locations');
    const fixture = TestBed.createComponent(LocationMapPage);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('You do not have permission to view locations.');
    expect(element.querySelector('input')).toBeNull();
    expect(element.querySelector('app-location-map-room')).toBeNull();
  });

  it('filters locations in response to search input', () => {
    const fixture = TestBed.createComponent(LocationMapPage);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const search = element.querySelector<HTMLInputElement>('input[type="search"]')!;
    expect(element.textContent).toContain('Room One');

    search.value = 'not present';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(element.textContent).toContain('No locations, plants or packages match your search.');
    expect(element.querySelector('app-location-map-room')).toBeNull();
  });

  it('hides a layer when toggled and omits controls for inaccessible layers', () => {
    permissions.delete('packages');
    const fixture = TestBed.createComponent(LocationMapPage);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const layers = element.querySelectorAll<HTMLInputElement>('input[type="checkbox"]');
    expect(layers).toHaveLength(1);
    expect(element.querySelector('app-location-map-plant-card')).not.toBeNull();
    expect(element.querySelector('app-location-map-package-card')).toBeNull();

    layers[0].click();
    fixture.detectChanges();

    expect(element.querySelector('app-location-map-plant-card')).toBeNull();
    expect(element.textContent).toContain('Empty');
  });
});
