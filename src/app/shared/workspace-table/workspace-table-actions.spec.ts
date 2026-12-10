import { TestBed } from '@angular/core/testing';
import { MasterDataRecord } from '../../domain/master-data';
import { WorkspaceTableActions } from './workspace-table-actions';

describe('WorkspaceTableActions', () => {
  it('emits record actions and respects the permission inputs', async () => {
    await TestBed.configureTestingModule({ imports: [WorkspaceTableActions] }).compileComponents();
    const fixture = TestBed.createComponent(WorkspaceTableActions);
    const record: MasterDataRecord = { id: 'vehicle-1', fields: { make: 'Ford' } };
    fixture.componentRef.setInput('record', record);
    fixture.componentRef.setInput('recordLabel', 'Ford Transit');
    const edits: MasterDataRecord[] = [];
    const removals: MasterDataRecord[] = [];
    fixture.componentInstance.edit.subscribe((value) => edits.push(value));
    fixture.componentInstance.remove.subscribe((value) => removals.push(value));
    fixture.detectChanges();

    fixture.nativeElement.querySelector('button')?.click();
    expect(edits).toEqual([record]);
    expect(fixture.nativeElement.querySelector('button[aria-label="Delete Ford Transit"]')).not.toBeNull();

    fixture.componentRef.setInput('canUpdate', false);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('button:not([aria-label])')).toBeNull();
    fixture.nativeElement.querySelector('button[aria-label="Delete Ford Transit"]')?.click();
    expect(removals).toEqual([record]);

    fixture.componentRef.setInput('canDelete', false);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('button')).toBeNull();
  });
});
