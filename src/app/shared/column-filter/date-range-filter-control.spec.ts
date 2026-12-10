import { TestBed } from '@angular/core/testing';
import { DateRangeFilterControl } from './date-range-filter-control';

describe('DateRangeFilterControl', () => {
  it('emits calendar bounds and marks a reversed range invalid', async () => {
    await TestBed.configureTestingModule({
      imports: [DateRangeFilterControl],
    }).compileComponents();
    const fixture = TestBed.createComponent(DateRangeFilterControl);
    fixture.componentRef.setInput('key', 'createdAt');
    fixture.componentRef.setInput('label', 'Created at');
    const emitted: unknown[] = [];
    fixture.componentInstance.filterChange.subscribe((filter) => emitted.push(filter));
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const from = element.querySelector<HTMLInputElement>(
      'input[aria-label="Created at from"]',
    );
    if (!from) throw new Error('Start date control is missing.');
    from.value = '2026-01-15';
    from.dispatchEvent(new Event('input'));
    expect(emitted[0]).toEqual({ type: 'dateRange', from: '2026-01-15', to: null });

    fixture.componentRef.setInput('filter', {
      type: 'dateRange',
      from: '2026-02-01',
      to: '2026-01-01',
    });
    fixture.detectChanges();
    expect(from.getAttribute('aria-invalid')).toBe('true');
    expect(from.getAttribute('aria-describedby')).toBe('range-error-createdAt');
    expect(element.querySelector('[role="alert"]')?.textContent)
      .toContain('Start date must not be after end date.');
  });

  it('clears a date bound as null', async () => {
    await TestBed.configureTestingModule({
      imports: [DateRangeFilterControl],
    }).compileComponents();
    const fixture = TestBed.createComponent(DateRangeFilterControl);
    fixture.componentRef.setInput('key', 'createdAt');
    fixture.componentRef.setInput('label', 'Created at');
    fixture.componentRef.setInput('filter', {
      type: 'dateRange',
      from: '2026-01-01',
      to: '2026-02-01',
    });
    const emitted: unknown[] = [];
    fixture.componentInstance.filterChange.subscribe((filter) => emitted.push(filter));
    fixture.detectChanges();

    const from = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(
      'input[aria-label="Created at from"]',
    ) as HTMLInputElement;
    from.value = '';
    from.dispatchEvent(new Event('input'));
    expect(emitted).toEqual([{ type: 'dateRange', from: null, to: '2026-02-01' }]);
  });
});
