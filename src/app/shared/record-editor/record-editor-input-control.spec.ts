import { TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { RecordEditorInputControl } from './record-editor-input-control';

describe('RecordEditorInputControl', () => {
  it('binds input constraints and form values', async () => {
    await TestBed.configureTestingModule({ imports: [RecordEditorInputControl] }).compileComponents();
    const fixture = TestBed.createComponent(RecordEditorInputControl);
    const control = new FormControl('5', { nonNullable: true });
    fixture.componentRef.setInput('id', 'quantity');
    fixture.componentRef.setInput('type', 'number');
    fixture.componentRef.setInput('control', control);
    fixture.componentRef.setInput('required', true);
    fixture.componentRef.setInput('min', 0);
    fixture.componentRef.setInput('max', 100);
    fixture.componentRef.setInput('step', 0.5);
    fixture.componentRef.setInput('ariaInvalid', true);
    fixture.componentRef.setInput('describedBy', 'quantity-error');
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    expect(input.value).toBe('5');
    expect(input.required).toBe(true);
    expect(input.min).toBe('0');
    expect(input.max).toBe('100');
    expect(input.step).toBe('0.5');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe('quantity-error');

    input.value = '7.5';
    input.dispatchEvent(new Event('input'));
    expect(control.value).toBe('7.5');
  });

  it('renders a generated-value note and read-only state when requested', async () => {
    await TestBed.configureTestingModule({ imports: [RecordEditorInputControl] }).compileComponents();
    const fixture = TestBed.createComponent(RecordEditorInputControl);
    fixture.componentRef.setInput('id', 'tagId');
    fixture.componentRef.setInput('type', 'text');
    fixture.componentRef.setInput('control', new FormControl('', { nonNullable: true }));
    fixture.componentRef.setInput('readOnly', true);
    fixture.componentRef.setInput('generatedNote', true);
    fixture.detectChanges();

    expect((fixture.nativeElement.querySelector('input') as HTMLInputElement).readOnly).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('A demo tag number is generated');
  });
});
