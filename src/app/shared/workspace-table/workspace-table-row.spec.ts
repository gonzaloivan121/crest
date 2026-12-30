import { TestBed } from '@angular/core/testing';
import { MasterDataRecord } from '../../domain/master-data';
import { WorkspaceTableRow } from './workspace-table-row';

describe('WorkspaceTableRow', () => {
  it('renders formatted values and emits selection and record actions', async () => {
    await TestBed.configureTestingModule({ imports: [WorkspaceTableRow] }).compileComponents();
    const fixture = TestBed.createComponent(WorkspaceTableRow);
    const record: MasterDataRecord = {
      id: 'vehicle-1',
      fields: {
        make: 'Ford',
        model: 'Transit 250',
        status: 'Active',
        price: 35.5,
        createdAt: '2024-01-01T00:00:00.000Z',
      },
    };
    fixture.componentRef.setInput('record', record);
    fixture.componentRef.setInput('columns', [
      { key: 'status', label: 'Status' },
      { key: 'price', label: 'Price' },
      { key: 'createdAt', label: 'Created at' },
    ]);
    fixture.componentRef.setInput('selectable', true);
    fixture.componentRef.setInput('canUpdate', false);
    fixture.componentRef.setInput('dateZone', 'utc');
    const selections: { readonly record: MasterDataRecord; readonly event: Event }[] = [];
    const removals: MasterDataRecord[] = [];
    fixture.componentInstance.rowSelection.subscribe((value) => selections.push(value));
    fixture.componentInstance.remove.subscribe((value) => removals.push(value));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-badge')?.textContent?.trim()).toBe('Active');
    expect(fixture.nativeElement.querySelector('time')?.getAttribute('datetime'))
      .toBe('2024-01-01T00:00:00.000Z');
    expect(fixture.nativeElement.textContent).toContain('$35.50');
    expect(fixture.nativeElement.querySelector('input[aria-label="Select Ford Transit 250"]'))
      .not.toBeNull();
    expect(fixture.nativeElement.querySelector('td')?.classList.contains('relative'))
      .toBe(true);
    expect(fixture.nativeElement.querySelector('td > div')?.classList.contains('justify-center'))
      .toBe(true);
    expect(fixture.nativeElement.querySelector('button[aria-label="Delete Ford Transit 250"]'))
      .not.toBeNull();

    const checkbox = fixture.nativeElement.querySelector('input[type="checkbox"]') as HTMLInputElement;
    checkbox.click();
    expect(selections).toHaveLength(1);
    expect(selections[0].record).toBe(record);
    fixture.nativeElement.querySelector('button[aria-label="Delete Ford Transit 250"]')?.click();
    expect(removals).toEqual([record]);
  });

  it('shows a dash for non-Wholesale transport prices', async () => {
    await TestBed.configureTestingModule({ imports: [WorkspaceTableRow] }).compileComponents();
    const fixture = TestBed.createComponent(WorkspaceTableRow);
    fixture.componentRef.setInput('record', {
      id: 'transport-1',
      fields: { type: 'Affiliated', price: 0 },
    });
    fixture.componentRef.setInput('columns', [{ key: 'type', label: 'Type' }, { key: 'price', label: 'Price' }]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('—');
  });
});
