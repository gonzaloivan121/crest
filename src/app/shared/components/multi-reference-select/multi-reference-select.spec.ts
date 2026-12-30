import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appIcons } from '../../../app.icons';
import { MultiReferenceSelect } from './multi-reference-select';

describe('MultiReferenceSelect', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [MultiReferenceSelect],
      providers: [provideIcons(appIcons)],
    });
  });

  it('filters references and emits changes while preserving existing selections', () => {
    const fixture = TestBed.createComponent(MultiReferenceSelect);
    fixture.componentRef.setInput('id', 'roles');
    fixture.componentRef.setInput('label', 'Roles');
    fixture.componentRef.setInput('options', [
      { value: 'a', label: 'Admin' },
      { value: 'b', label: 'Buyer' },
      { value: 'c', label: 'Closed', disabled: true },
    ]);
    fixture.componentRef.setInput('selectedValues', ['a']);
    const changed = vi.fn();
    fixture.componentInstance.selectedValuesChange.subscribe(changed);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const checkboxes = element.querySelectorAll<HTMLInputElement>('input[type="checkbox"]');
    expect(checkboxes[0].checked).toBe(true);
    expect(checkboxes[2].disabled).toBe(true);
    const search = element.querySelector<HTMLInputElement>('#roles-search')!;
    search.value = 'buyer';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(element.querySelectorAll('input[type="checkbox"]')).toHaveLength(1);
    element.querySelector<HTMLInputElement>('input[type="checkbox"]')!.click();
    expect(changed).toHaveBeenCalledWith(['a', 'b']);
  });

  it('explains when a search has no matching references', () => {
    const fixture = TestBed.createComponent(MultiReferenceSelect);
    fixture.componentRef.setInput('id', 'roles');
    fixture.componentRef.setInput('label', 'Roles');
    fixture.componentRef.setInput('options', [{ value: 'a', label: 'Admin' }]);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const search = element.querySelector<HTMLInputElement>('#roles-search')!;
    search.value = 'missing';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(element.textContent).toContain('No matching options.');
  });
});
