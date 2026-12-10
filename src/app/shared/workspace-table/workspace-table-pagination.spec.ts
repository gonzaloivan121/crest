import { TestBed } from '@angular/core/testing';
import { WorkspaceTablePagination } from './workspace-table-pagination';

describe('WorkspaceTablePagination', () => {
  it('reports the current range and emits page and page-size changes', async () => {
    await TestBed.configureTestingModule({
      imports: [WorkspaceTablePagination],
    }).compileComponents();
    const fixture = TestBed.createComponent(WorkspaceTablePagination);
    fixture.componentRef.setInput('totalRecords', 37);
    fixture.componentRef.setInput('recordsOnPage', 10);
    fixture.componentRef.setInput('pageSize', 10);
    fixture.componentRef.setInput('pageIndex', 1);
    fixture.componentRef.setInput('pageCount', 4);
    const pages: number[] = [];
    const sizes: (number | 'all')[] = [];
    fixture.componentInstance.pageChange.subscribe((page) => pages.push(page));
    fixture.componentInstance.pageSizeChange.subscribe((size) => sizes.push(size));
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Showing 11 to 20 of 37 records');
    expect(element.textContent).toContain('Page 2 of 4');
    element.querySelector<HTMLButtonElement>('button')?.click();
    element.querySelector<HTMLButtonElement>('button:nth-of-type(2)')?.click();
    const pageSize = element.querySelector<HTMLSelectElement>(
      'select[aria-label="Rows per page"]',
    );
    if (!pageSize) throw new Error('Rows per page control is missing.');
    pageSize.value = 'all';
    pageSize.dispatchEvent(new Event('change'));
    pageSize.value = 'invalid';
    pageSize.dispatchEvent(new Event('change'));

    expect(pages).toEqual([0, 2]);
    expect(sizes).toEqual(['all']);
  });

  it('shows an empty range and disables navigation when there are no records', async () => {
    await TestBed.configureTestingModule({
      imports: [WorkspaceTablePagination],
    }).compileComponents();
    const fixture = TestBed.createComponent(WorkspaceTablePagination);
    fixture.componentRef.setInput('totalRecords', 0);
    fixture.componentRef.setInput('recordsOnPage', 0);
    fixture.componentRef.setInput('pageSize', 10);
    fixture.componentRef.setInput('pageIndex', 0);
    fixture.componentRef.setInput('pageCount', 0);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Showing 0 to 0 of 0 records');
    const buttons = element.querySelectorAll('button') as NodeListOf<HTMLButtonElement>;
    expect(buttons[0].disabled).toBe(true);
    expect(buttons[1].disabled).toBe(true);
  });
});
