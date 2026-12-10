import { TestBed } from '@angular/core/testing';
import { DataToolbar } from './data-toolbar';

describe('DataToolbar', () => {
  it('displays counts and emits the changed search query', async () => {
    await TestBed.configureTestingModule({ imports: [DataToolbar] }).compileComponents();
    const fixture = TestBed.createComponent(DataToolbar);
    fixture.componentRef.setInput('recordCount', 23);
    fixture.componentRef.setInput('selectedCount', 2);
    fixture.componentRef.setInput('entityLabel', 'Packages');
    fixture.componentRef.setInput('query', 'PKG');
    const queries: string[] = [];
    fixture.componentInstance.queryChange.subscribe((query) => queries.push(query));
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('23 records');
    expect(element.textContent).toContain('2 selected');
    const search = element.querySelector<HTMLInputElement>('input[type="search"]');
    if (!search) throw new Error('Search control is missing.');
    expect(search.value).toBe('PKG');
    search.value = 'new query';
    search.dispatchEvent(new Event('input'));
    expect(queries).toEqual(['new query']);

    fixture.componentRef.setInput('selectedCount', 0);
    fixture.detectChanges();
    expect(element.textContent).not.toContain('selected');
  });
});
