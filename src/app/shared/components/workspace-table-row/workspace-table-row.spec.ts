import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { WorkspaceTableRow } from './workspace-table-row';

describe('WorkspaceTableRow', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [WorkspaceTableRow],
      providers: [provideRouter([])],
    });
  });

  it('renders the record and forwards selection and edit events', () => {
    const record = { id: 'location-1', fields: { locationName: 'Room One', status: 'Active' } };
    const fixture = TestBed.createComponent(WorkspaceTableRow);
    fixture.componentRef.setInput('record', record);
    fixture.componentRef.setInput('columns', [
      { key: 'locationName', label: 'Location' },
      { key: 'status', label: 'Status' },
    ]);
    fixture.componentRef.setInput('selectable', true);
    const selected = vi.fn();
    const edited = vi.fn();
    fixture.componentInstance.rowSelection.subscribe(selected);
    fixture.componentInstance.edit.subscribe(edited);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('Room One');
    expect(element.textContent).toContain('Active');
    const checkbox = element.querySelector<HTMLInputElement>(
      'input[aria-label="Select Room One"]',
    )!;
    checkbox.click();
    expect(selected).toHaveBeenCalledWith({ record, event: expect.any(MouseEvent) });
    element.querySelector<HTMLButtonElement>('button[aria-label="Edit Room One"]')!.click();
    expect(edited).toHaveBeenCalledWith(record);
  });

  it('hides selection and action controls when disallowed', () => {
    const fixture = TestBed.createComponent(WorkspaceTableRow);
    fixture.componentRef.setInput('record', { id: 'record-1', fields: { name: 'One' } });
    fixture.componentRef.setInput('columns', [{ key: 'name', label: 'Name' }]);
    fixture.componentRef.setInput('canUpdate', false);
    fixture.componentRef.setInput('canDelete', false);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('input[type="checkbox"]')).toBeNull();
    expect(element.querySelector('app-workspace-table-actions')).toBeNull();
  });
});
