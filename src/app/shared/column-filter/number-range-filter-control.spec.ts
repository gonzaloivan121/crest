import { TestBed } from '@angular/core/testing';
import { NumberRangeFilterControl } from './number-range-filter-control';

describe('NumberRangeFilterControl', () => {
  it('emits numeric bounds and labels an invalid range accessibly', async () => {
    await TestBed.configureTestingModule({
      imports: [NumberRangeFilterControl],
    }).compileComponents();
    const fixture = TestBed.createComponent(NumberRangeFilterControl);
    fixture.componentRef.setInput('key', 'quantity');
    fixture.componentRef.setInput('label', 'Quantity');
    const emitted: unknown[] = [];
    fixture.componentInstance.filterChange.subscribe((filter) => emitted.push(filter));
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const minimum = element.querySelector<HTMLInputElement>(
      'input[aria-label="Quantity minimum"]',
    );
    if (!minimum) throw new Error('Minimum quantity control is missing.');
    minimum.value = '12.5';
    minimum.dispatchEvent(new Event('input'));
    expect(emitted[0]).toEqual({ type: 'numberRange', min: 12.5, max: null });

    fixture.componentRef.setInput('filter', { type: 'numberRange', min: 20, max: 10 });
    fixture.detectChanges();
    expect(minimum.getAttribute('aria-invalid')).toBe('true');
    expect(minimum.getAttribute('aria-describedby')).toBe('range-error-quantity');
    expect(element.querySelector('[role="alert"]')?.textContent)
      .toContain('Minimum must not exceed maximum.');
  });

  it('clears a bound as null', async () => {
    await TestBed.configureTestingModule({
      imports: [NumberRangeFilterControl],
    }).compileComponents();
    const fixture = TestBed.createComponent(NumberRangeFilterControl);
    fixture.componentRef.setInput('key', 'quantity');
    fixture.componentRef.setInput('label', 'Quantity');
    fixture.componentRef.setInput('filter', { type: 'numberRange', min: 2, max: 8 });
    const emitted: unknown[] = [];
    fixture.componentInstance.filterChange.subscribe((filter) => emitted.push(filter));
    fixture.detectChanges();

    const minimum = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(
      'input[aria-label="Quantity minimum"]',
    ) as HTMLInputElement;
    minimum.value = '';
    minimum.dispatchEvent(new Event('input'));
    expect(emitted).toEqual([{ type: 'numberRange', min: null, max: 8 }]);
  });
});
