import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIcons } from '@ng-icons/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appIcons } from '../../../app.icons';
import { WorkspaceTable } from './workspace-table';

describe('WorkspaceTable', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [WorkspaceTable],
      providers: [provideRouter([]), provideIcons(appIcons)],
    });
  });

  it('emits row, shift-range, page selection, and sorting actions', () => {
    const records = [
      { id: 'one', fields: { name: 'One' } },
      { id: 'two', fields: { name: 'Two' } },
      { id: 'three', fields: { name: 'Three' } },
    ];
    const fixture = TestBed.createComponent(WorkspaceTable);
    fixture.componentRef.setInput('caption', 'Records');
    fixture.componentRef.setInput('columns', [{ key: 'name', label: 'Name' }]);
    fixture.componentRef.setInput('records', records);
    fixture.componentRef.setInput('totalRecords', 3);
    fixture.componentRef.setInput('pageSize', 10);
    fixture.componentRef.setInput('pageIndex', 0);
    fixture.componentRef.setInput('pageCount', 1);
    fixture.componentRef.setInput('selectable', true);
    const toggle = vi.fn();
    const range = vi.fn();
    const page = vi.fn();
    const sort = vi.fn();
    fixture.componentInstance.selectionToggle.subscribe(toggle);
    fixture.componentInstance.selectionRangeChange.subscribe(range);
    fixture.componentInstance.pageSelectionChange.subscribe(page);
    fixture.componentInstance.sortChange.subscribe(sort);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    element.querySelector<HTMLInputElement>('input[aria-label="Select One"]')!.click();
    expect(toggle).toHaveBeenCalledWith({ id: 'one', selected: true });
    element
      .querySelector<HTMLInputElement>('input[aria-label="Select Three"]')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }));
    expect(range).toHaveBeenCalledWith({ ids: ['one', 'two', 'three'], selected: true });
    element
      .querySelector<HTMLInputElement>('input[aria-label="Select all rows on this page"]')!
      .click();
    expect(page).toHaveBeenCalledWith(true);
    element
      .querySelector<HTMLButtonElement>('button[aria-label="Sort by Name, ascending"]')!
      .click();
    expect(sort).toHaveBeenCalledWith('name');
  });

  it('renders the empty state with selection disabled', () => {
    const fixture = TestBed.createComponent(WorkspaceTable);
    fixture.componentRef.setInput('caption', 'Records');
    fixture.componentRef.setInput('columns', [{ key: 'name', label: 'Name' }]);
    fixture.componentRef.setInput('records', []);
    fixture.componentRef.setInput('totalRecords', 0);
    fixture.componentRef.setInput('pageSize', 10);
    fixture.componentRef.setInput('pageIndex', 0);
    fixture.componentRef.setInput('pageCount', 1);
    fixture.componentRef.setInput('selectable', true);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('No records match your search.');
    expect(
      element.querySelector<HTMLInputElement>('input[aria-label="Select all rows on this page"]')
        ?.disabled,
    ).toBe(true);
  });
});
