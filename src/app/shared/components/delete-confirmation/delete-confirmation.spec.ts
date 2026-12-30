import { Component, forwardRef, input, output } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Modal } from '../modal/modal';
import { DeleteConfirmation } from './delete-confirmation';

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

describe('DeleteConfirmation', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [DeleteConfirmation],
      providers: [provideRouter([])],
    }).overrideComponent(DeleteConfirmation, {
      remove: { imports: [Modal] },
      add: { imports: [ModalStub] },
    });
  });

  it('emits confirmation after the dialog closes', () => {
    const fixture = TestBed.createComponent(DeleteConfirmation);
    fixture.componentRef.setInput('recordName', 'Room One');
    const confirm = vi.fn();
    fixture.componentInstance.confirm.subscribe(confirm);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const button = Array.from(element.querySelectorAll('button')).find(
      (item) => item.textContent?.trim() === 'Delete record',
    )!;
    button.click();

    expect(confirm).toHaveBeenCalledOnce();
  });

  it('prevents deletion when other records reference the target', () => {
    const fixture = TestBed.createComponent(DeleteConfirmation);
    fixture.componentRef.setInput('recordName', 'Room One');
    fixture.componentRef.setInput('references', [
      {
        entityKind: 'plants',
        entityLabel: 'Plants',
        recordId: 'plant-1',
        recordLabel: 'Plant One',
        fieldLabel: 'Location',
        preview: { label: 'Plant One', fields: [] },
      },
    ]);
    const confirm = vi.fn();
    fixture.componentInstance.confirm.subscribe(confirm);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const button = Array.from(element.querySelectorAll('button')).find(
      (item) => item.textContent?.trim() === 'Resolve references first',
    )!;

    expect(button.disabled).toBe(true);
    expect(element.querySelector('[role="alert"]')?.textContent).toContain('Plant One');
    button.click();
    expect(confirm).not.toHaveBeenCalled();
  });
});
