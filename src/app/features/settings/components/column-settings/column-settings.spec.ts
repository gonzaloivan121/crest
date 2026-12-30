import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appIcons } from '../../../../app.icons';
import { ColumnSettings } from './column-settings';

describe('ColumnSettings', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ColumnSettings],
      providers: [provideIcons(appIcons)],
    });
  });

  it('emits visibility changes and prevents hiding the last visible column', () => {
    const fixture = TestBed.createComponent(ColumnSettings);
    fixture.componentRef.setInput('columns', [
      { key: 'name', label: 'Name' },
      { key: 'status', label: 'Status' },
    ]);
    const changed = vi.fn();
    fixture.componentInstance.columnsChange.subscribe(changed);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    element.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')[0].click();

    const preferences = [
      { key: 'name', visible: false },
      { key: 'status', visible: true },
    ];
    expect(changed).toHaveBeenCalledWith(preferences);
    fixture.componentRef.setInput('preferences', preferences);
    fixture.detectChanges();
    expect(element.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')[1].disabled).toBe(
      true,
    );
  });

  it('emits a reordered list and announces the new position', () => {
    const fixture = TestBed.createComponent(ColumnSettings);
    fixture.componentRef.setInput('columns', [
      { key: 'name', label: 'Name' },
      { key: 'status', label: 'Status' },
    ]);
    const changed = vi.fn();
    fixture.componentInstance.columnsChange.subscribe(changed);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    element.querySelector<HTMLButtonElement>('button[aria-label="Move Status up"]')!.click();
    fixture.detectChanges();

    expect(changed).toHaveBeenCalledWith([
      { key: 'status', visible: true },
      { key: 'name', visible: true },
    ]);
    expect(element.querySelector('[aria-live="polite"]')?.textContent).toContain(
      'Status moved to position 1 of 2.',
    );
  });
});
