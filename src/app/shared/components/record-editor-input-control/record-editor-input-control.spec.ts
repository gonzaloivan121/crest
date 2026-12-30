import { FormControl } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { RecordEditorInputControl } from './record-editor-input-control';

describe('RecordEditorInputControl', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [RecordEditorInputControl] });
  });

  it('connects the form control and exposes validation attributes', () => {
    const fixture = TestBed.createComponent(RecordEditorInputControl);
    const control = new FormControl('1', { nonNullable: true });
    fixture.componentRef.setInput('id', 'quantity');
    fixture.componentRef.setInput('type', 'number');
    fixture.componentRef.setInput('control', control);
    fixture.componentRef.setInput('min', 0);
    fixture.componentRef.setInput('max', 10);
    fixture.componentRef.setInput('ariaInvalid', true);
    fixture.componentRef.setInput('describedBy', 'quantity-error');
    fixture.detectChanges();
    const input = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('input')!;

    expect(input.value).toBe('1');
    expect(input.getAttribute('aria-describedby')).toBe('quantity-error');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.max).toBe('10');
    input.value = '5';
    input.dispatchEvent(new Event('input'));
    expect(control.value).toBe('5');
  });
});
