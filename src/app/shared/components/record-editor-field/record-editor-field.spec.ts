import { FormControl } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { beforeEach, describe, expect, it } from 'vitest';
import { appIcons } from '../../../app.icons';
import { RecordEditorField } from './record-editor-field';

describe('RecordEditorField', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [RecordEditorField],
      providers: [provideIcons(appIcons)],
    });
  });

  it('renders validation messages and associates them with the field', () => {
    const fixture = TestBed.createComponent(RecordEditorField);
    fixture.componentRef.setInput('field', {
      key: 'name',
      label: 'Name',
      type: 'text',
      required: true,
    });
    fixture.componentRef.setInput('control', new FormControl('', { nonNullable: true }));
    fixture.componentRef.setInput('label', 'Name');
    fixture.componentRef.setInput('required', true);
    fixture.componentRef.setInput('invalid', true);
    fixture.componentRef.setInput('validationMessage', 'Name is required.');
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const input = element.querySelector<HTMLInputElement>('#field-name')!;

    expect(input.required).toBe(true);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe('error-name');
    expect(element.querySelector('#error-name')?.textContent).toContain('Name is required.');
  });

  it('uses the multi-reference control when selecting multiple references', () => {
    const fixture = TestBed.createComponent(RecordEditorField);
    fixture.componentRef.setInput('field', { key: 'roles', label: 'Roles', type: 'multiSelect' });
    fixture.componentRef.setInput('control', new FormControl('', { nonNullable: true }));
    fixture.componentRef.setInput('label', 'Roles');
    fixture.componentRef.setInput('required', false);
    fixture.componentRef.setInput('invalid', false);
    fixture.componentRef.setInput('validationMessage', '');
    fixture.componentRef.setInput('multipleReference', true);
    fixture.componentRef.setInput('emptyMessage', 'No roles available.');
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('app-record-editor-reference-control')).not.toBeNull();
    expect(element.textContent).toContain('No roles available.');
    expect(element.querySelector('app-record-editor-input-control')).toBeNull();
  });
});
