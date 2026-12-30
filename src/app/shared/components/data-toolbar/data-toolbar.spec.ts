import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DataToolbar } from './data-toolbar';

describe('DataToolbar', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [DataToolbar] });
  });

  it('shows counts and emits the entered search query', () => {
    const fixture = TestBed.createComponent(DataToolbar);
    fixture.componentRef.setInput('recordCount', 12);
    fixture.componentRef.setInput('selectedCount', 2);
    fixture.componentRef.setInput('entityLabel', 'Locations');
    fixture.componentRef.setInput('query', 'room');
    const changed = vi.fn();
    fixture.componentInstance.queryChange.subscribe(changed);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const input = element.querySelector<HTMLInputElement>('input[type="search"]')!;

    expect(element.textContent).toContain('12 records');
    expect(element.textContent).toContain('2 selected');
    expect(input.value).toBe('room');
    input.value = 'garden';
    input.dispatchEvent(new Event('input'));
    expect(changed).toHaveBeenCalledWith('garden');
  });
});
