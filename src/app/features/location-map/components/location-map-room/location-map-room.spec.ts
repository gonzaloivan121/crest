import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { LocationMapNode } from '../../../../domain/location-map';
import { LocationMapRoom } from './location-map-room';

describe('LocationMapRoom', () => {
  const reference = {
    kind: 'locations' as const,
    recordId: 'room-1',
    label: 'Room One',
    preview: { label: 'Room One', fields: [] },
  };
  const node: LocationMapNode = {
    id: 'room-1',
    name: 'Room One',
    type: 'Room',
    inactive: true,
    children: [],
    plants: [
      {
        id: 'plant-1',
        plant: { ...reference, kind: 'plants' },
        strain: null,
        growthStage: 'Flowering',
        status: 'Active',
      },
    ],
    packages: [
      {
        id: 'package-1',
        package: { ...reference, kind: 'packages' },
        item: null,
        quantity: 3,
        unit: 'Each',
        status: 'Active',
      },
    ],
    totalPlants: 1,
    totalPackages: 1,
    reference,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [LocationMapRoom], providers: [provideRouter([])] });
  });

  it('renders inactive state, layers and an accessible heading from its input', () => {
    const fixture = TestBed.createComponent(LocationMapRoom);
    fixture.componentRef.setInput('node', node);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const section = element.querySelector('section')!;

    expect(section.getAttribute('aria-labelledby')).toBe('location-map-room-1');
    expect(section.classList.contains('border-dashed')).toBe(true);
    expect(element.textContent).toContain('Inactive');
    expect(element.querySelector('app-location-map-plant-card')).not.toBeNull();
    expect(element.querySelector('app-location-map-package-card')).not.toBeNull();
  });

  it('shows an empty state when both layers are hidden', () => {
    const fixture = TestBed.createComponent(LocationMapRoom);
    fixture.componentRef.setInput('node', node);
    fixture.componentRef.setInput('showPlants', false);
    fixture.componentRef.setInput('showPackages', false);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('app-location-map-plant-card')).toBeNull();
    expect(element.querySelector('app-location-map-package-card')).toBeNull();
    expect(element.textContent).toContain('Empty');
  });
});
