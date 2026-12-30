import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NumberRangeFilterControl } from './number-range-filter-control';

describe('NumberRangeFilterControl', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [NumberRangeFilterControl] });
  });

  it('emits numeric and cleared bounds while preserving the other bound', () => {
    const fixture = TestBed.createComponent(NumberRangeFilterControl);
    fixture.componentRef.setInput('key', 'quantity');
    fixture.componentRef.setInput('label', 'Quantity');
    fixture.componentRef.setInput('filter', { type: 'numberRange', min: 0, max: 10 });
    const changed = vi.fn();
    fixture.componentInstance.filterChange.subscribe(changed);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const min = element.querySelector<HTMLInputElement>('#range-min-quantity')!;
    expect(min.value).toBe('0');
    min.value = '';
    min.dispatchEvent(new Event('input'));
    expect(changed).toHaveBeenLastCalledWith({ type: 'numberRange', min: null, max: 10 });
    const max = element.querySelector<HTMLInputElement>('#range-max-quantity')!;
    max.value = '12.5';
    max.dispatchEvent(new Event('input'));
    expect(changed).toHaveBeenLastCalledWith({ type: 'numberRange', min: 0, max: 12.5 });
  });

  it('marks reversed bounds invalid and describes the error', () => {
    const fixture = TestBed.createComponent(NumberRangeFilterControl);
    fixture.componentRef.setInput('key', 'quantity');
    fixture.componentRef.setInput('label', 'Quantity');
    fixture.componentRef.setInput('filter', { type: 'numberRange', min: 10, max: 5 });
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('#range-min-quantity')?.getAttribute('aria-invalid')).toBe('true');
    expect(element.querySelector('#range-max-quantity')?.getAttribute('aria-describedby')).toBe(
      'range-error-quantity',
    );
    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'Minimum must not exceed maximum',
    );
  });
});
