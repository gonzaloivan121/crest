import { TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { RecordEditorSelectControl } from './record-editor-select-control';

describe('RecordEditorSelectControl', () => {
  it('renders disabled options, validation attributes and emits changes', async () => {
    await TestBed.configureTestingModule({
      imports: [RecordEditorSelectControl],
    }).compileComponents();
    const fixture = TestBed.createComponent(RecordEditorSelectControl);
    const control = new FormControl('', { nonNullable: true });
    fixture.componentRef.setInput('id', 'roleId');
    fixture.componentRef.setInput('control', control);
    fixture.componentRef.setInput('required', true);
    fixture.componentRef.setInput('invalid', true);
    fixture.componentRef.setInput('errorId', 'error-roleId');
    fixture.componentRef.setInput('placeholder', 'Select a role');
    fixture.componentRef.setInput('options', [
      { value: 'role-1', label: 'Administrator' },
      { value: 'role-2', label: 'Inactive role', disabled: true },
    ]);
    fixture.componentRef.setInput('showEmptyMessage', true);
    fixture.componentRef.setInput('emptyMessage', 'Add a role first.');
    fixture.detectChanges();

    const select = fixture.nativeElement.querySelector('select') as HTMLSelectElement;
    expect(select.required).toBe(true);
    expect(select.getAttribute('aria-invalid')).toBe('true');
    expect(select.getAttribute('aria-describedby')).toBe('error-roleId');
    expect(select.options[0].disabled).toBe(true);
    expect(select.options[2].disabled).toBe(true);
    expect(select.options[2].textContent).toContain('(Inactive)');
    expect(fixture.nativeElement.textContent).toContain('Add a role first.');

    select.value = 'role-1';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    expect(control.value).toBe('role-1');
  });
});
