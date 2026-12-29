import { FormControl } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { appIcons } from '../../app.icons';
import { chooseOption, openSelect } from '../../testing/searchable-select';
import { RecordEditorField } from './record-editor-field';

describe('RecordEditorField', () => {
  it('renders labeled select options and forwards field changes', async () => {
    await TestBed.configureTestingModule({
      imports: [RecordEditorField],
      providers: [provideIcons(appIcons)],
    }).compileComponents();
    const fixture = TestBed.createComponent(RecordEditorField);
    fixture.componentRef.setInput('field', {
      key: 'status',
      label: 'Status',
      type: 'select',
      options: ['active', 'inactive'],
      optionLabels: { active: 'Active', inactive: 'Inactive' },
    });
    const control = new FormControl('', { nonNullable: true });
    fixture.componentRef.setInput('control', control);
    fixture.componentRef.setInput('label', 'Status');
    fixture.componentRef.setInput('required', true);
    fixture.componentRef.setInput('invalid', false);
    fixture.componentRef.setInput('validationMessage', '');
    fixture.componentRef.setInput('selectField', true);
    fixture.detectChanges();

    const options = openSelect(fixture, 'field-status');
    expect(options.map((option) => option.textContent?.trim())).toEqual(['Active', 'Inactive']);
    expect(fixture.nativeElement.querySelector('#field-status').getAttribute('aria-required'))
      .toBe('true');

    chooseOption(fixture, 'field-status', 'active');
    expect(control.value).toBe('active');
  });

  it('renders inputs with a conditional validation description', async () => {
    await TestBed.configureTestingModule({ imports: [RecordEditorField] }).compileComponents();
    const fixture = TestBed.createComponent(RecordEditorField);
    fixture.componentRef.setInput('field', {
      key: 'tagId',
      label: 'Tag number',
      type: 'text',
      visibleWhen: { fieldKey: 'assignedEntity', value: 'Package' },
    });
    fixture.componentRef.setInput('control', new FormControl('', { nonNullable: true }));
    fixture.componentRef.setInput('label', 'Tag number');
    fixture.componentRef.setInput('required', false);
    fixture.componentRef.setInput('invalid', false);
    fixture.componentRef.setInput('validationMessage', '');
    fixture.componentRef.setInput('hasFormValidationError', true);
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe('form-validation-error');
  });

  it('forwards multiple-reference selection changes', async () => {
    await TestBed.configureTestingModule({ imports: [RecordEditorField] }).compileComponents();
    const fixture = TestBed.createComponent(RecordEditorField);
    fixture.componentRef.setInput('field', {
      key: 'permissions',
      label: 'Permissions',
      type: 'multiSelect',
      multipleReference: true,
    });
    fixture.componentRef.setInput('control', new FormControl('', { nonNullable: true }));
    fixture.componentRef.setInput('label', 'Permissions');
    fixture.componentRef.setInput('required', false);
    fixture.componentRef.setInput('invalid', false);
    fixture.componentRef.setInput('validationMessage', '');
    fixture.componentRef.setInput('multipleReference', true);
    fixture.componentRef.setInput('referenceOptions', [
      { value: 'permission-1', label: 'Read Packages' },
    ]);
    const selections: (readonly string[])[] = [];
    fixture.componentInstance.referenceSelectionChange.subscribe((value) => selections.push(value));
    fixture.detectChanges();

    const checkbox = fixture.nativeElement.querySelector(
      'app-multi-reference-select input[type="checkbox"]',
    ) as HTMLInputElement;
    checkbox.click();
    expect(selections).toEqual([['permission-1']]);
  });
});
