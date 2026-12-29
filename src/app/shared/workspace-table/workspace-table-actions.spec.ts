import { TestBed } from '@angular/core/testing';
import { MasterDataRecord, transportStatuses } from '../../domain/master-data';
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

  it('shows only permitted actions for scheduled or in-progress transports', async () => {
    await TestBed.configureTestingModule({ imports: [WorkspaceTableActions] }).compileComponents();
    const fixture = TestBed.createComponent(WorkspaceTableActions);
    const record = (status: string): MasterDataRecord => ({ id: 'transport-1', fields: { status } });
    fixture.componentRef.setInput('recordLabel', 'TRA-1');
    fixture.componentRef.setInput('record', record(transportStatuses.scheduled));
    fixture.componentRef.setInput('transportActions', true);
    const cancelled: MasterDataRecord[] = [];
    const completed: MasterDataRecord[] = [];
    fixture.componentInstance.cancelTransport.subscribe((value) => cancelled.push(value));
    fixture.componentInstance.completeTransport.subscribe((value) => completed.push(value));
    fixture.detectChanges();

    fixture.nativeElement.querySelector('button[aria-label="Cancel TRA-1"]')?.click();
    expect(cancelled).toHaveLength(1);
    expect(fixture.nativeElement.querySelector('button[aria-label="Complete TRA-1"]')).toBeNull();
    fixture.componentRef.setInput('record', record(transportStatuses.inProgress));
    fixture.detectChanges();
    fixture.nativeElement.querySelector('button[aria-label="Complete TRA-1"]')?.click();
    expect(completed).toHaveLength(1);
    expect(fixture.nativeElement.querySelector('button[aria-label="Cancel TRA-1"]')).not.toBeNull();
    fixture.componentRef.setInput('record', record(transportStatuses.completed));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('button[aria-label="Complete TRA-1"]')).toBeNull();
    fixture.componentRef.setInput('record', record(transportStatuses.scheduled));
    fixture.componentRef.setInput('transportActions', false);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('button[aria-label="Cancel TRA-1"]')).toBeNull();
  });
});
