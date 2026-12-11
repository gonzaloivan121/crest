import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { App } from '../../../app';
import { MASTER_DATA_REPOSITORY, MasterDataStore } from '../../../data/master-data.store';
import { HarvestEntry, validateHarvestEntries } from '../../../domain/harvest';
import { setupAppTest } from '../../../testing/app-test-setup';

const flowering = 'plant-0003';
const entry: HarvestEntry = {
  plantId: flowering,
  itemId: 'item-0001',
  locationId: 'location-0002',
  quantity: 120.5,
  unit: 'Grams',
};

describe('harvesting', () => {
  it('validates weight, item and growth stage', () => {
    const data = new MasterDataStore().snapshot();
    expect(validateHarvestEntries([entry], data)).toEqual([{}]);

    const [errors] = validateHarvestEntries(
      [{ ...entry, plantId: 'plant-0001', quantity: 0, itemId: 'item-0010' }],
      data,
    );
    expect(Object.keys(errors).sort()).toEqual(['itemId', 'plantId', 'quantity']);
  });

  it('creates packages and harvests and marks the plants as harvested in one commit', () => {
    const store = new MasterDataStore();
    const [harvest] = store.harvest([entry]);

    const created = store.list('packages').find((record) => record.id === harvest.fields['packageId']);
    expect(created?.fields['packageLabel']).toMatch(/^PKG-\d{4}-\d{4}$/);
    expect(created?.fields).toMatchObject({ quantity: 120.5, unit: 'Grams', strainId: 'strain-0003', status: 'Active' });
    expect(harvest.fields).toMatchObject({ plantId: flowering, packageId: created?.id, unit: 'Grams' });
    expect(store.list('plants').find((record) => record.id === flowering)?.fields['growthStage']).toBe('Harvested');
    expect(() => store.harvest([entry])).toThrow('harvest details are invalid');
  });
});

describe('Harvest action', () => {
  setupAppTest();

  async function openPlants() {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/workspace/plants');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, compiled: fixture.nativeElement as HTMLElement };
  }

  function select(compiled: HTMLElement, plantId: string): void {
    compiled.querySelector<HTMLInputElement>(`#record-${plantId} input[type="checkbox"]`)?.click();
  }

  function harvestButton(compiled: HTMLElement): HTMLButtonElement | undefined {
    return Array.from(compiled.querySelectorAll('[role="toolbar"] button')).find(
      (button): button is HTMLButtonElement => button.textContent?.trim() === 'Harvest',
    );
  }

  it('only appears when every selected plant is flowering and harvests after validation', async () => {
    const { fixture, compiled } = await openPlants();
    select(compiled, 'plant-0001');
    fixture.detectChanges();
    expect(harvestButton(compiled)).toBeUndefined();

    select(compiled, 'plant-0001');
    select(compiled, flowering);
    fixture.detectChanges();
    harvestButton(compiled)?.click();
    fixture.detectChanges();

    const dialog = compiled.querySelector<HTMLDialogElement>('dialog');
    expect(dialog?.textContent).toContain('Harvest 1 plant');
    const plantLink = dialog?.querySelector<HTMLAnchorElement>(`legend a[href="/workspace/plants/${flowering}"]`);
    expect(plantLink).toBeTruthy();
    expect(dialog?.querySelector(`#${plantLink?.getAttribute('aria-describedby')}`)?.textContent)
      .toContain('Growth stage: Flowering');
    const submit = () => {
      dialog?.querySelector<HTMLFormElement>('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
      fixture.detectChanges();
    };
    submit();
    expect(dialog?.textContent).toContain('Enter a weight greater than zero.');

    const weight = dialog?.querySelector<HTMLInputElement>('#harvest-quantity-0');
    if (!weight) {
      throw new Error('Weight input is missing.');
    }
    weight.value = '84.2';
    weight.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    submit();
    dialog?.dispatchEvent(new Event('animationend'));
    fixture.detectChanges();

    const repository = TestBed.inject(MASTER_DATA_REPOSITORY);
    expect(repository.list('harvests')).toHaveLength(4);
    expect(repository.list('plants').find((plant) => plant.id === flowering)?.fields['growthStage']).toBe('Harvested');
    expect(compiled.textContent).toContain('1 plant harvested into a package.');
    const harvest = repository.list('harvests').at(-1);
    const harvestedPackage = repository.list('packages').find((record) => record.id === harvest?.fields['packageId']);
    const notice = compiled.querySelector('[role="status"]');
    expect(Array.from(notice?.querySelectorAll('strong') ?? []).map((element) => element.textContent))
      .toEqual([harvestedPackage?.fields['packageLabel'], harvest?.fields['harvestLabel']]);
    const packageLink = notice?.querySelector<HTMLAnchorElement>(`a[href="/workspace/packages/${harvestedPackage?.id}"]`);
    expect(notice?.querySelector(`a[href="/workspace/harvests/${harvest?.id}"]`)).not.toBeNull();
    expect(packageLink).toBeTruthy();
    packageLink?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(TestBed.inject(Router).url).toBe(`/workspace/packages/${harvestedPackage?.id}`);
    expect(compiled.querySelector(`#record-${harvestedPackage?.id}`)?.getAttribute('aria-current')).toBe('true');
  });
});
