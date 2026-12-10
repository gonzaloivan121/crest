import { TestBed } from '@angular/core/testing';
import { RecordEditorReferenceControl } from './record-editor-reference-control';

describe('RecordEditorReferenceControl', () => {
  it('forwards selected values and shows the empty-state message', async () => {
    await TestBed.configureTestingModule({
      imports: [RecordEditorReferenceControl],
    }).compileComponents();
    const fixture = TestBed.createComponent(RecordEditorReferenceControl);
    fixture.componentRef.setInput('id', 'permissions');
    fixture.componentRef.setInput('label', 'Permissions');
    fixture.componentRef.setInput('options', [
      { value: 'permission-1', label: 'Read Packages' },
      { value: 'permission-2', label: 'Update Packages' },
    ]);
    fixture.componentRef.setInput('selectedValues', ['permission-1']);
    fixture.componentRef.setInput('hasOptions', false);
    fixture.componentRef.setInput('emptyMessage', 'No permissions are available.');
    const selections: (readonly string[])[] = [];
    fixture.componentInstance.selectionChange.subscribe((value) => selections.push(value));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No permissions are available.');
    const checkboxes = fixture.nativeElement.querySelectorAll(
      'app-multi-reference-select input[type="checkbox"]',
    ) as NodeListOf<HTMLInputElement>;
    expect(checkboxes[0].checked).toBe(true);
    expect(checkboxes[1].disabled).toBe(false);
    checkboxes[1].click();
    expect(selections).toEqual([['permission-1', 'permission-2']]);
  });
});
