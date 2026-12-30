import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RecordEditorReferenceControl } from './record-editor-reference-control';

describe('RecordEditorReferenceControl', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [RecordEditorReferenceControl] });
  });

  it('forwards selected references from its child control', () => {
    const fixture = TestBed.createComponent(RecordEditorReferenceControl);
    fixture.componentRef.setInput('id', 'roles');
    fixture.componentRef.setInput('label', 'Roles');
    fixture.componentRef.setInput('options', [{ value: 'role-1', label: 'Manager' }]);
    fixture.componentRef.setInput('hasOptions', true);
    const changed = vi.fn();
    fixture.componentInstance.selectionChange.subscribe(changed);
    fixture.detectChanges();
    const checkbox = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(
      'input[type="checkbox"]',
    )!;
    checkbox.click();

    expect(changed).toHaveBeenCalledWith(['role-1']);
  });

  it('shows the supplied guidance when no options exist', () => {
    const fixture = TestBed.createComponent(RecordEditorReferenceControl);
    fixture.componentRef.setInput('id', 'roles');
    fixture.componentRef.setInput('label', 'Roles');
    fixture.componentRef.setInput('emptyMessage', 'Create a role first.');
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Create a role first.');
  });
});
