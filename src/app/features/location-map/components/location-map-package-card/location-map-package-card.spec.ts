import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { LocationMapPackage } from '../../../../domain/location-map';
import { LocationMapPackageCard } from './location-map-package-card';

describe('LocationMapPackageCard', () => {
  const pkg: LocationMapPackage = {
    id: 'package-1',
    package: {
      kind: 'packages',
      recordId: 'package-1',
      label: 'Package One',
      preview: { label: 'Package One', fields: [] },
    },
    item: null,
    quantity: 12,
    unit: 'Each',
    status: 'Active',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [LocationMapPackageCard],
      providers: [provideRouter([])],
    });
  });

  it('renders package details and the missing-item state', () => {
    const fixture = TestBed.createComponent(LocationMapPackageCard);
    fixture.componentRef.setInput('pkg', pkg);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('Package One');
    expect(element.textContent).toContain('12 Each');
    expect(element.textContent).toContain('Active');
    expect(element.textContent).toContain('Unknown item');
  });

  it('renders the item reference when present', () => {
    const fixture = TestBed.createComponent(LocationMapPackageCard);
    fixture.componentRef.setInput('pkg', {
      ...pkg,
      item: {
        kind: 'items',
        recordId: 'item-1',
        label: 'Item One',
        preview: { label: 'Item One', fields: [] },
      },
    } satisfies LocationMapPackage);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('Item One');
    expect(element.textContent).not.toContain('Unknown item');
    expect(element.querySelectorAll('app-reference-link')).toHaveLength(2);
  });
});
