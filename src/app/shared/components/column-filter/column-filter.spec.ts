import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appIcons } from '../../../app.icons';
import { ColumnFilter } from './column-filter';

describe('ColumnFilter', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ColumnFilter],
      providers: [provideIcons(appIcons)],
    });
  });

  it('forwards child filter changes and clears active filters', () => {
    const fixture = TestBed.createComponent(ColumnFilter);
    fixture.componentRef.setInput('definition', { type: 'text', key: 'name', label: 'Name' });
    fixture.componentRef.setInput('filter', {
      type: 'text',
      conditions: [{ operator: 'contains', value: 'room', join: 'and' }],
    });
    const changed = vi.fn();
    fixture.componentInstance.filterChange.subscribe(changed);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const input = element.querySelector<HTMLInputElement>('#filter-value-name')!;
    input.value = 'garden';
    input.dispatchEvent(new Event('input'));
    expect(changed).toHaveBeenCalledWith({
      type: 'text',
      conditions: [{ operator: 'contains', value: 'garden', join: 'and' }],
    });
    element
      .querySelector<HTMLButtonElement>('button[aria-label="Clear Name filter (Text active)"]')!
      .click();
    expect(changed).toHaveBeenLastCalledWith(null);
  });

  it('renders the control corresponding to its definition', () => {
    const fixture = TestBed.createComponent(ColumnFilter);
    fixture.componentRef.setInput('definition', {
      type: 'numberRange',
      key: 'amount',
      label: 'Amount',
    });
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('app-number-range-filter-control')).not.toBeNull();
    expect(element.querySelector('app-text-filter-control')).toBeNull();
    expect(element.querySelector('button[aria-label^="Clear"]')).toBeNull();
  });
});
