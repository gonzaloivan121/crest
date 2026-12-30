import { Component, forwardRef, input, output } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appIcons } from '../../../app.icons';
import { EntityDefinition } from '../../../domain/master-data';
import { Modal } from '../modal/modal';
import { RecordEditor } from './record-editor';

@Component({
  selector: 'app-modal',
  template: '<h2>{{ title() }}</h2><ng-content />',
  providers: [{ provide: Modal, useExisting: forwardRef(() => ModalStub) }],
})
class ModalStub {
  readonly title = input.required<string>();
  readonly closed = output<void>();
  isClosing(): boolean {
    return false;
  }
  close(): void {
    this.closed.emit();
  }
}

describe('RecordEditor', () => {
  const definition: EntityDefinition = {
    label: 'Items',
    singularLabel: 'Item',
    description: 'Items',
    referenceLabelField: 'name',
    columns: [{ key: 'name', label: 'Name' }],
    fields: [
      { key: 'name', label: 'Name', type: 'text', required: true },
      { key: 'quantity', label: 'Quantity', type: 'number' },
    ],
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [RecordEditor],
      providers: [provideIcons(appIcons)],
    }).overrideComponent(RecordEditor, {
      remove: { imports: [Modal] },
      add: { imports: [ModalStub] },
    });
  });

  it('validates required fields and emits normalized values when saved', () => {
    const fixture = TestBed.createComponent(RecordEditor);
    fixture.componentRef.setInput('definition', definition);
    const saved = vi.fn();
    fixture.componentInstance.save.subscribe(saved);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const form = element.querySelector('form')!;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(saved).not.toHaveBeenCalled();
    expect(element.textContent).toContain('Name is required.');

    const name = element.querySelector<HTMLInputElement>('#field-name')!;
    name.value = '  Garden  ';
    name.dispatchEvent(new Event('input'));
    const quantity = element.querySelector<HTMLInputElement>('#field-quantity')!;
    quantity.value = '2.5';
    quantity.dispatchEvent(new Event('input'));
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(saved).toHaveBeenCalledWith({ name: 'Garden', quantity: 2.5 });
  });

  it('emits cancel without saving when the editor closes', () => {
    const fixture = TestBed.createComponent(RecordEditor);
    fixture.componentRef.setInput('definition', definition);
    const cancelled = vi.fn();
    const saved = vi.fn();
    fixture.componentInstance.cancel.subscribe(cancelled);
    fixture.componentInstance.save.subscribe(saved);
    fixture.detectChanges();
    const buttons = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button'));
    buttons.find((button) => button.textContent?.trim() === 'Cancel')!.click();

    expect(cancelled).toHaveBeenCalledOnce();
    expect(saved).not.toHaveBeenCalled();
  });
});
