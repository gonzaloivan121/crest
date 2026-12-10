import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { App } from '../../app';
import { setupAppTest } from '../../testing/app-test-setup';

describe('ColumnFilter integration', () => {
  setupAppTest();

  it('combines text filter conditions and filters by date range', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/workspace/packages');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    compiled.querySelector<HTMLButtonElement>('button[aria-controls="workspace-filters-panel"]')?.click();
    fixture.detectChanges();
    const set = (selector: string, value: string): void => {
      const control = compiled.querySelector<HTMLInputElement>(selector);
      if (!control) throw new Error(`Missing ${selector}`);
      control.value = value;
      control.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
    };
    const operatorLabels = Array.from(
      compiled.querySelectorAll('#filter-operator-packageLabel option'),
    ).map((option) => option.textContent?.trim());
    expect(operatorLabels).toEqual(['Contains', 'Equals', 'Starts with', 'Ends with']);

    set('#filter-value-packageLabel', '0060');
    compiled.querySelector<HTMLButtonElement>('button[aria-label="Add OR condition to Package"]')?.click();
    fixture.detectChanges();
    set('#filter-value-packageLabel-1', '0061');
    expect(Array.from(compiled.querySelectorAll('tbody tr[id^="record-"]')).map((row) => row.id))
      .toEqual(['record-package-0019', 'record-package-0020']);

    compiled.querySelector<HTMLButtonElement>('button[aria-label="Remove Package condition 2"]')?.click();
    fixture.detectChanges();
    expect(compiled.querySelectorAll('tbody tr[id^="record-"]')).toHaveLength(1);

    set('input[aria-label="Created at from"]', '2999-01-01');
    expect(compiled.querySelectorAll('tbody tr[id^="record-"]')).toHaveLength(0);
    set('input[aria-label="Created at from"]', '');
    expect(compiled.querySelectorAll('tbody tr[id^="record-"]')).toHaveLength(1);
  });

  it('filters and sorts records through the table controls', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/workspace/packages');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    compiled.querySelector<HTMLButtonElement>('button[aria-controls="workspace-filters-panel"]')?.click();
    fixture.detectChanges();
    const packageFilter = compiled.querySelector(
      '#filter-value-packageLabel',
    ) as HTMLInputElement;
    packageFilter.value = '0060';
    packageFilter.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    expect(compiled.querySelectorAll('tbody tr')).toHaveLength(1);
    expect(compiled.querySelector('tbody tr')?.id).toBe('record-package-0019');

    packageFilter.value = '';
    packageFilter.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    const itemFilter = compiled.querySelector(
      '#filter-options-search-itemId',
    ) as HTMLInputElement;
    itemFilter.value = 'Pre-roll - 1 g';
    itemFilter.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    const itemOption = Array.from(compiled.querySelectorAll<HTMLLabelElement>(
      '[aria-label="Item filter options"] label',
    )).find((label) => label.textContent?.includes('Pre-roll - 1 g'))
      ?.querySelector<HTMLInputElement>('input[type="checkbox"]');
    itemOption?.click();
    fixture.detectChanges();
    const itemRows = compiled.querySelectorAll('tbody tr[id^="record-"]');
    expect(itemRows.length).toBeGreaterThan(0);
    expect(
      Array.from(itemRows).every((row) =>
        row.querySelector('td:nth-child(3)')?.textContent?.includes('Pre-roll - 1 g'),
      ),
    ).toBe(true);

    compiled.querySelector<HTMLButtonElement>(
      'button[aria-label^="Clear Item filter"]',
    )?.click();
    fixture.detectChanges();

    const quantityMin = compiled.querySelector<HTMLInputElement>(
      'input[aria-label="Quantity minimum"]',
    );
    const quantityMax = compiled.querySelector<HTMLInputElement>(
      'input[aria-label="Quantity maximum"]',
    );
    if (quantityMin && quantityMax) {
      quantityMin.value = '200';
      quantityMin.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
      quantityMax.value = '250';
      quantityMax.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();

      const quantityRows = compiled.querySelectorAll('tbody tr[id^="record-"]');
      expect(quantityRows.length).toBeGreaterThan(0);
      expect(
        Array.from(quantityRows).every((row) => {
          const quantity = Number(row.querySelector('td:nth-child(5)')?.textContent?.trim());
          return quantity >= 200 && quantity <= 250;
        }),
      ).toBe(true);

      quantityMin.value = '300';
      quantityMin.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
      expect(compiled.textContent).toContain('Minimum must not exceed maximum.');

      quantityMin.value = '';
      quantityMin.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
      quantityMax.value = '';
      quantityMax.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
    }

    compiled.querySelector('button[aria-label="Sort by Quantity, ascending"]')?.dispatchEvent(
      new Event('click', { bubbles: true }),
    );
    fixture.detectChanges();

    expect(compiled.querySelector('tbody tr')?.id).toBe('record-package-0003');

    compiled.querySelector<HTMLButtonElement>(
      'button[aria-label="Sort by Quantity, descending"]',
    )?.click();
    fixture.detectChanges();
    expect(
      Number(compiled.querySelector('tbody tr td:nth-child(5)')?.textContent?.trim()),
    ).toBeGreaterThanOrEqual(320);
    expect(
      compiled.querySelector('th[aria-sort="descending"] button')?.getAttribute('aria-label'),
    ).toBe('Remove sorting by Quantity');

    compiled.querySelector<HTMLButtonElement>(
      'button[aria-label="Remove sorting by Quantity"]',
    )?.click();
    fixture.detectChanges();
    expect(compiled.querySelector('tbody tr')?.id).toBe('record-package-0001');
    expect(compiled.querySelector('th:nth-child(2)[aria-sort="none"] button')?.getAttribute('aria-label'))
      .toBe('Sort by Package, ascending');
  });
});
