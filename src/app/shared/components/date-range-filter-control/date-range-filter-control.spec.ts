import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DateRangeFilterControl } from './date-range-filter-control';

describe('DateRangeFilterControl', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [DateRangeFilterControl] });
  });

  it('emits changed dates and clears a bound without losing the other', () => {
    const fixture = TestBed.createComponent(DateRangeFilterControl);
    fixture.componentRef.setInput('key', 'created');
    fixture.componentRef.setInput('label', 'Created');
    fixture.componentRef.setInput('filter', {
      type: 'dateRange',
      from: '2026-01-01',
      to: '2026-12-31',
    });
    const changed = vi.fn();
    fixture.componentInstance.filterChange.subscribe(changed);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const from = element.querySelector<HTMLInputElement>('#range-from-created')!;
    from.value = '';
    from.dispatchEvent(new Event('input'));
    expect(changed).toHaveBeenLastCalledWith({ type: 'dateRange', from: null, to: '2026-12-31' });
    const to = element.querySelector<HTMLInputElement>('#range-to-created')!;
    to.value = '2026-06-01';
    to.dispatchEvent(new Event('input'));
    expect(changed).toHaveBeenLastCalledWith({
      type: 'dateRange',
      from: '2026-01-01',
      to: '2026-06-01',
    });
  });

  it('marks a reversed range invalid and links its error', () => {
    const fixture = TestBed.createComponent(DateRangeFilterControl);
    fixture.componentRef.setInput('key', 'created');
    fixture.componentRef.setInput('label', 'Created');
    fixture.componentRef.setInput('filter', {
      type: 'dateRange',
      from: '2026-12-31',
      to: '2026-01-01',
    });
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('#range-from-created')?.getAttribute('aria-invalid')).toBe('true');
    expect(element.querySelector('#range-to-created')?.getAttribute('aria-describedby')).toBe(
      'range-error-created',
    );
    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'Start date must not be after end date',
    );
  });
});
