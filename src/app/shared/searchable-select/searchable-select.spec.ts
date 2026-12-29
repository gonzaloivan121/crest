import { TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { provideIcons } from '@ng-icons/core';
import { appIcons } from '../../app.icons';
import { chooseOption, openSelect } from '../../testing/searchable-select';
import { RecordEditorField } from '../record-editor/record-editor-field';

async function createSelect(initialValue = '', required = false) {
  await TestBed.configureTestingModule({
    imports: [RecordEditorField],
    providers: [provideIcons(appIcons)],
  }).compileComponents();
  const fixture = TestBed.createComponent(RecordEditorField);
  const control = new FormControl(initialValue, { nonNullable: true });
  fixture.componentRef.setInput('field', { key: 'categoryId', label: 'Category', type: 'select' });
  fixture.componentRef.setInput('control', control);
  fixture.componentRef.setInput('label', 'Category');
  fixture.componentRef.setInput('required', required);
  fixture.componentRef.setInput('invalid', false);
  fixture.componentRef.setInput('validationMessage', '');
  fixture.componentRef.setInput('selectField', true);
  fixture.componentRef.setInput('referenceField', true);
  fixture.componentRef.setInput('hasReferenceOptions', true);
  fixture.componentRef.setInput('referenceOptions', [
    { value: 'flower', label: 'Flower' },
    { value: 'edibles', label: 'Edibles', disabled: true },
    { value: 'extracts', label: 'Extracts' },
  ]);
  fixture.detectChanges();
  const page = fixture.nativeElement as HTMLElement;
  const trigger = page.querySelector<HTMLButtonElement>('#field-categoryId')!;
  const search = () => page.querySelector<HTMLInputElement>('#field-categoryId-search');
  const type = (query: string) => {
    search()!.value = query;
    search()!.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const press = (key: string) => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    search()!.dispatchEvent(event);
    fixture.detectChanges();
    return event;
  };
  return { fixture, control, page, trigger, search, type, press };
}

describe('SearchableSelect', () => {
  it('searches the options and selects a match', async () => {
    const { fixture, control, page, trigger, search, type } = await createSelect();
    const focus = vi.spyOn(HTMLInputElement.prototype, 'focus');
    expect(openSelect(fixture, 'field-categoryId')).toHaveLength(4);
    expect(focus.mock.contexts).toContain(search());
    focus.mockRestore();

    type('  EXTR ');
    expect(page.querySelectorAll('[role="option"]')).toHaveLength(1);
    type('missing');
    expect(page.querySelector('[role="status"]')?.textContent).toContain('No matching options.');
    type('extr');
    chooseOption(fixture, 'field-categoryId', 'extracts');

    expect(control.value).toBe('extracts');
    expect(control.dirty).toBe(true);
    expect(trigger.textContent?.trim()).toBe('Extracts');
    expect(search()).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('marks inactive options and does not let them be selected', async () => {
    const { fixture, control, trigger } = await createSelect();
    const inactive = openSelect(fixture, 'field-categoryId')[2];
    expect(inactive.getAttribute('aria-disabled')).toBe('true');
    expect(inactive.querySelector('app-option-label')?.classList).toContain('italic');
    expect(inactive.textContent).toContain('Inactive');
    inactive.click();
    expect(control.value).toBe('');

    control.setValue('edibles');
    fixture.detectChanges();
    expect(trigger.querySelector('app-option-label')?.classList).toContain('italic');
    expect(trigger.textContent).toContain('Inactive');
  });

  it('supports the keyboard without submitting the form or closing the dialog', async () => {
    const { fixture, control, page, search, press } = await createSelect('flower', true);
    openSelect(fixture, 'field-categoryId');
    const escape = press('Escape');
    expect(search()).toBeNull();
    expect(escape.defaultPrevented).toBe(true);

    openSelect(fixture, 'field-categoryId');
    press('ArrowDown');
    expect(search()!.getAttribute('aria-activedescendant')).toBe('field-categoryId-option-2');
    expect(press('Enter').defaultPrevented).toBe(true);
    expect(control.value).toBe('extracts');
    expect(page.querySelector('[role="listbox"]')).toBeNull();
  });

  it('keeps the highlight when the options are rebuilt', async () => {
    const { fixture, control, search, press } = await createSelect('flower', true);
    openSelect(fixture, 'field-categoryId');
    press('ArrowDown');
    fixture.componentRef.setInput('referenceOptions', [
      { value: 'flower', label: 'Flower' },
      { value: 'extracts', label: 'Extracts' },
    ]);
    fixture.detectChanges();

    expect(search()!.getAttribute('aria-activedescendant')).toBe('field-categoryId-option-1');
    press('Enter');
    expect(control.value).toBe('extracts');
  });

  it('starts a search when typing on the closed field', async () => {
    const { fixture, trigger, search } = await createSelect();
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'e', cancelable: true }));
    fixture.detectChanges();

    expect(search()!.value).toBe('e');
  });

  it('closes and marks the control touched when focus leaves', async () => {
    const { fixture, control, search } = await createSelect('', true);
    openSelect(fixture, 'field-categoryId');
    search()!.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    fixture.detectChanges();

    expect(search()).toBeNull();
    expect(control.touched).toBe(true);
    expect(control.hasError('required')).toBe(true);
  });
});
