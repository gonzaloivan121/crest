import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { LocationMapPlant } from '../../../../domain/location-map';
import { LocationMapPlantCard } from './location-map-plant-card';

describe('LocationMapPlantCard', () => {
  const plant: LocationMapPlant = {
    id: 'plant-1',
    plant: {
      kind: 'plants',
      recordId: 'plant-1',
      label: 'Plant One',
      preview: { label: 'Plant One', fields: [] },
    },
    strain: null,
    growthStage: 'Flowering',
    status: 'Active',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [LocationMapPlantCard],
      providers: [provideRouter([])],
    });
  });

  it('renders plant details and the missing-strain state', () => {
    const fixture = TestBed.createComponent(LocationMapPlantCard);
    fixture.componentRef.setInput('plant', plant);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('Plant One');
    expect(element.textContent).toContain('Flowering');
    expect(element.textContent).toContain('Active');
    expect(element.textContent).toContain('No strain');
  });

  it('renders the strain reference when present', () => {
    const fixture = TestBed.createComponent(LocationMapPlantCard);
    fixture.componentRef.setInput('plant', {
      ...plant,
      strain: {
        kind: 'strains',
        recordId: 'strain-1',
        label: 'Strain One',
        preview: { label: 'Strain One', fields: [] },
      },
    } satisfies LocationMapPlant);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('Strain One');
    expect(element.textContent).not.toContain('No strain');
    expect(element.querySelectorAll('app-reference-link')).toHaveLength(2);
  });
});
