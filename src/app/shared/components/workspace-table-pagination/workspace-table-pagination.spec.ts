import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { WorkspaceTablePagination } from './workspace-table-pagination';

describe('WorkspaceTablePagination', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [WorkspaceTablePagination] });
  });

  it('renders the current range and emits page and page-size changes', () => {
    const fixture = TestBed.createComponent(WorkspaceTablePagination);
    fixture.componentRef.setInput('totalRecords', 25);
    fixture.componentRef.setInput('recordsOnPage', 10);
    fixture.componentRef.setInput('pageSize', 10);
    fixture.componentRef.setInput('pageIndex', 1);
    fixture.componentRef.setInput('pageCount', 3);
    const pageChange = vi.fn();
    const sizeChange = vi.fn();
    fixture.componentInstance.pageChange.subscribe(pageChange);
    fixture.componentInstance.pageSizeChange.subscribe(sizeChange);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('Showing 11 to 20 of 25 records');
    const buttons = element.querySelectorAll<HTMLButtonElement>('button');
    buttons[1].click();
    expect(pageChange).toHaveBeenCalledWith(2);
    const size = element.querySelector<HTMLSelectElement>('#rows-per-page')!;
    size.value = 'all';
    size.dispatchEvent(new Event('change'));
    expect(sizeChange).toHaveBeenCalledWith('all');
  });

  it('disables navigation and displays zero range for an empty table', () => {
    const fixture = TestBed.createComponent(WorkspaceTablePagination);
    fixture.componentRef.setInput('totalRecords', 0);
    fixture.componentRef.setInput('recordsOnPage', 0);
    fixture.componentRef.setInput('pageSize', 'all');
    fixture.componentRef.setInput('pageIndex', 0);
    fixture.componentRef.setInput('pageCount', 1);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('Showing 0 to 0 of 0 records');
    expect(
      Array.from(element.querySelectorAll<HTMLButtonElement>('button')).every(
        (button) => button.disabled,
      ),
    ).toBe(true);
  });
});
