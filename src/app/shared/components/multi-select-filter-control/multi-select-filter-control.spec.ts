import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MultiSelectFilterControl } from './multi-select-filter-control';

describe('MultiSelectFilterControl', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [MultiSelectFilterControl] });
  });

  it('filters options and emits selections while preserving existing values', () => {
    const fixture = TestBed.createComponent(MultiSelectFilterControl);
    fixture.componentRef.setInput('key', 'status');
    fixture.componentRef.setInput('label', 'Status');
    fixture.componentRef.setInput('options', [
      { value: 'active', label: 'Active' },
      { value: 'inactive', label: 'Inactive' },
    ]);
    fixture.componentRef.setInput('filter', { type: 'multiSelect', values: ['active'] });
    const changed = vi.fn();
    fixture.componentInstance.filterChange.subscribe(changed);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const search = element.querySelector<HTMLInputElement>('input[type="search"]')!;
    search.value = 'inactive';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(element.querySelectorAll('input[type="checkbox"]')).toHaveLength(1);
    element.querySelector<HTMLInputElement>('input[type="checkbox"]')!.click();
    expect(changed).toHaveBeenCalledWith({ type: 'multiSelect', values: ['active', 'inactive'] });
  });

  it('clears the option search when the filter is reset', () => {
    const fixture = TestBed.createComponent(MultiSelectFilterControl);
    fixture.componentRef.setInput('key', 'status');
    fixture.componentRef.setInput('label', 'Status');
    fixture.componentRef.setInput('options', [{ value: 'active', label: 'Active' }]);
    fixture.componentRef.setInput('filter', { type: 'multiSelect', values: ['active'] });
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const search = element.querySelector<HTMLInputElement>('input[type="search"]')!;
    search.value = 'missing';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(element.textContent).toContain('No matching options.');

    fixture.componentRef.setInput('filter', null);
    fixture.detectChanges();
    expect(search.value).toBe('');
    expect(element.textContent).toContain('Active');
  });
});
