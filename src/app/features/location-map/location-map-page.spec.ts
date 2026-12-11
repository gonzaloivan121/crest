import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { App } from '../../app';
import { setupAppTest } from '../../testing/app-test-setup';

describe('LocationMapPage integration', () => {
  setupAppTest();

  it('should render locations with their packages and quantities', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/map');
    fixture.detectChanges();
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Location map');
    expect(compiled.textContent).toContain('Flower Room 1');
    expect(compiled.textContent).toContain('Flower - 3.5 g');
    expect(compiled.textContent).toContain('240 Each');
    expect(compiled.querySelector('a[href="/workspace/items/item-0001"]')).not.toBeNull();
    expect(compiled.querySelector('a[href="/workspace/locations/location-0002"]')?.textContent).toContain('Flower Room 1');

    const search = compiled.querySelector<HTMLInputElement>('input[type="search"]');
    if (!search) throw new Error('Search control is missing.');
    search.value = 'Secure Storage';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(compiled.textContent).toContain('Secure Storage');
    expect(compiled.textContent).not.toContain('Flower Room 1');
  });
});
