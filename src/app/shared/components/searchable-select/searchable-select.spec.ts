import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appIcons } from '../../../app.icons';
import { SearchableSelect } from './searchable-select';

describe('SearchableSelect', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SearchableSelect],
      providers: [provideIcons(appIcons)],
    });
  });

  it('navigates enabled options with the keyboard and updates the form value', () => {
    const fixture = TestBed.createComponent(SearchableSelect);
    fixture.componentRef.setInput('id', 'location');
    fixture.componentRef.setInput('label', 'Location');
    fixture.componentRef.setInput('required', true);
    fixture.componentRef.setInput('options', [
      { value: 'one', label: 'One' },
      { value: 'disabled', label: 'Disabled', disabled: true },
      { value: 'two', label: 'Two' },
    ]);
    const change = vi.fn();
    const fieldChange = vi.fn();
    fixture.componentInstance.registerOnChange(change);
    fixture.componentInstance.fieldChange.subscribe(fieldChange);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const trigger = element.querySelector<HTMLButtonElement>('#location')!;
    trigger.click();
    fixture.detectChanges();
    const search = element.querySelector<HTMLInputElement>('#location-search')!;
    search.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    fixture.detectChanges();
    expect(search.getAttribute('aria-activedescendant')).toBe('location-option-2');
    search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    fixture.detectChanges();

    expect(change).toHaveBeenCalledWith('two');
    expect(fieldChange).toHaveBeenCalledOnce();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.textContent).toContain('Two');
  });

  it('filters options and does not select disabled entries', () => {
    const fixture = TestBed.createComponent(SearchableSelect);
    fixture.componentRef.setInput('id', 'location');
    fixture.componentRef.setInput('label', 'Location');
    fixture.componentRef.setInput('options', [
      { value: 'one', label: 'Room One' },
      { value: 'two', label: 'Room Two', disabled: true },
    ]);
    const change = vi.fn();
    fixture.componentInstance.registerOnChange(change);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    element.querySelector<HTMLButtonElement>('#location')!.click();
    fixture.detectChanges();
    const search = element.querySelector<HTMLInputElement>('#location-search')!;
    search.value = 'two';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    const option = element.querySelector<HTMLElement>('[role="option"]')!;
    expect(option.textContent).toContain('Room Two');
    expect(option.getAttribute('aria-disabled')).toBe('true');
    option.click();
    expect(change).not.toHaveBeenCalled();
  });
});
