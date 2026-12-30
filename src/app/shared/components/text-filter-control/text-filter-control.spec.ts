import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appIcons } from '../../../app.icons';
import { TextFilterControl } from './text-filter-control';

describe('TextFilterControl', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TextFilterControl],
      providers: [provideIcons(appIcons)],
    });
  });

  it('emits edited text and supports adding and removing conditions', () => {
    const fixture = TestBed.createComponent(TextFilterControl);
    fixture.componentRef.setInput('key', 'name');
    fixture.componentRef.setInput('label', 'Name');
    const changed = vi.fn();
    fixture.componentInstance.filterChange.subscribe(changed);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const search = element.querySelector<HTMLInputElement>('#filter-value-name')!;
    search.value = 'room';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(changed).toHaveBeenLastCalledWith({
      type: 'text',
      conditions: [{ operator: 'contains', value: 'room', join: 'and' }],
    });

    element
      .querySelector<HTMLButtonElement>('button[aria-label="Add OR condition to Name"]')!
      .click();
    fixture.detectChanges();
    expect(changed).toHaveBeenLastCalledWith({
      type: 'text',
      conditions: [
        { operator: 'contains', value: 'room', join: 'and' },
        { operator: 'contains', value: '', join: 'or' },
      ],
    });
    element
      .querySelector<HTMLButtonElement>('button[aria-label="Remove Name condition 2"]')!
      .click();
    expect(changed).toHaveBeenLastCalledWith({
      type: 'text',
      conditions: [{ operator: 'contains', value: 'room', join: 'and' }],
    });
  });

  it('renders external filter changes and caps conditions at five', () => {
    const fixture = TestBed.createComponent(TextFilterControl);
    fixture.componentRef.setInput('key', 'name');
    fixture.componentRef.setInput('label', 'Name');
    fixture.componentRef.setInput('filter', {
      type: 'text',
      conditions: Array.from({ length: 5 }, (_, index) => ({
        operator: 'equals',
        value: `value ${index}`,
        join: 'and',
      })),
    });
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelectorAll('input[type="search"]')).toHaveLength(5);
    expect(element.querySelector<HTMLInputElement>('#filter-value-name')?.value).toBe('value 0');
    expect(element.querySelector('button[aria-label="Add AND condition to Name"]')).toBeNull();

    fixture.componentRef.setInput('filter', null);
    fixture.detectChanges();
    expect(element.querySelectorAll('input[type="search"]')).toHaveLength(1);
    expect(element.querySelector<HTMLInputElement>('#filter-value-name')?.value).toBe('');
  });
});
