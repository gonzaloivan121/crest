import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { transportStatuses } from '../../../domain/master-data';
import { WorkspaceTableActions } from './workspace-table-actions';

describe('WorkspaceTableActions', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [WorkspaceTableActions] });
  });

  it('shows permitted record actions and emits the selected record', () => {
    const record = { id: 'item-1', fields: { status: 'Active' } };
    const fixture = TestBed.createComponent(WorkspaceTableActions);
    fixture.componentRef.setInput('record', record);
    fixture.componentRef.setInput('recordLabel', 'Item One');
    fixture.componentRef.setInput('canDelete', false);
    const edit = vi.fn();
    fixture.componentInstance.edit.subscribe(edit);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('button[aria-label="Delete Item One"]')).toBeNull();
    element.querySelector<HTMLButtonElement>('button[aria-label="Edit Item One"]')!.click();
    expect(edit).toHaveBeenCalledWith(record);
  });

  it('offers transport actions for the current status', () => {
    const record = { id: 'transport-1', fields: { status: transportStatuses.scheduled } };
    const fixture = TestBed.createComponent(WorkspaceTableActions);
    fixture.componentRef.setInput('record', record);
    fixture.componentRef.setInput('recordLabel', 'Transport One');
    fixture.componentRef.setInput('transportActions', true);
    const start = vi.fn();
    fixture.componentInstance.startTransport.subscribe(start);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    element.querySelector<HTMLButtonElement>('button[aria-label="Start Transport One"]')!.click();
    expect(start).toHaveBeenCalledWith(record);
    expect(element.querySelector('button[aria-label="Cancel Transport One"]')).not.toBeNull();
    expect(element.querySelector('button[aria-label="Complete Transport One"]')).toBeNull();
    fixture.componentRef.setInput('record', {
      ...record,
      fields: { status: transportStatuses.completed },
    });
    fixture.detectChanges();
    expect(element.querySelector('button[aria-label="Start Transport One"]')).toBeNull();
    expect(element.querySelector('button[aria-label="Cancel Transport One"]')).toBeNull();
  });
});
