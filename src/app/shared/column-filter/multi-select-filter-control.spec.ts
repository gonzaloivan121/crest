import { TestBed } from '@angular/core/testing';
import { MultiSelectFilterControl } from './multi-select-filter-control';

describe('MultiSelectFilterControl', () => {
  it('searches options and emits selection changes', async () => {
    await TestBed.configureTestingModule({
      imports: [MultiSelectFilterControl],
    }).compileComponents();
    const fixture = TestBed.createComponent(MultiSelectFilterControl);
    fixture.componentRef.setInput('key', 'itemId');
    fixture.componentRef.setInput('label', 'Item');
    fixture.componentRef.setInput('options', [
      { value: 'item-1', label: 'Pre-roll' },
      { value: 'item-2', label: 'Flower' },
    ]);
    fixture.componentRef.setInput('filter', { type: 'multiSelect', values: ['item-2'] });
    const emitted: unknown[] = [];
    fixture.componentInstance.filterChange.subscribe((filter) => emitted.push(filter));
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const search = element.querySelector<HTMLInputElement>(
      '#filter-options-search-itemId',
    );
    if (!search) throw new Error('Option search control is missing.');
    search.value = 'pre';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(element.textContent).toContain('Pre-roll');
    expect(element.textContent).not.toContain('Flower');
    const checkbox = element.querySelector(
      '[aria-label="Item filter options"] input[type="checkbox"]',
    ) as HTMLInputElement;
    checkbox.click();
    expect(emitted).toEqual([{ type: 'multiSelect', values: ['item-2', 'item-1'] }]);
  });

  it('clears the option search when the active filter is removed', async () => {
    await TestBed.configureTestingModule({
      imports: [MultiSelectFilterControl],
    }).compileComponents();
    const fixture = TestBed.createComponent(MultiSelectFilterControl);
    fixture.componentRef.setInput('key', 'itemId');
    fixture.componentRef.setInput('label', 'Item');
    fixture.componentRef.setInput('options', [
      { value: 'item-1', label: 'Pre-roll' },
      { value: 'item-2', label: 'Flower' },
    ]);
    fixture.componentRef.setInput('filter', { type: 'multiSelect', values: ['item-1'] });
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const search = element.querySelector<HTMLInputElement>('input[type="search"]');
    if (!search) throw new Error('Option search control is missing.');
    search.value = 'pre';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    fixture.componentRef.setInput('filter', null);
    fixture.detectChanges();

    expect(search.value).toBe('');
    expect(element.textContent).toContain('Flower');
  });
});
