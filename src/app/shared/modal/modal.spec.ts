import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { App } from '../../app';
import { setupAppTest } from '../../testing/app-test-setup';

describe('Modal integration', () => {
  setupAppTest();

  it('dismisses both modals after their closing animation without changing records', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/workspace/employees');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;

    for (const kind of ['editor', 'delete'] as const) {
      for (const method of ['close', 'cancel', 'escape', 'backdrop'] as const) {
        const opener = kind === 'editor'
          ? Array.from(compiled.querySelectorAll('button')).find(
              (button) => button.textContent?.includes('Add Employee'),
            )
          : compiled.querySelector<HTMLButtonElement>('#record-employee-0001 button[aria-label^="Delete "]');
        expect(opener).toBeTruthy();
        opener?.click();
        fixture.detectChanges();
        const dialog = compiled.querySelector<HTMLDialogElement>('dialog');
        if (!dialog) {
          throw new Error('Modal dialog is missing.');
        }
        expect(dialog.open).toBe(true);
        expect(compiled.querySelector('section[aria-labelledby="page-title"]')?.contains(dialog))
          .toBe(false);
        dialog.dispatchEvent(new MouseEvent('pointerdown', { clientX: 0, clientY: 0, bubbles: true }));
        dialog.dispatchEvent(new MouseEvent('click', { clientX: 100, clientY: 100, bubbles: true }));
        fixture.detectChanges();
        expect(dialog.classList.contains('closing')).toBe(false);

        if (method === 'close') {
          const closeButton = dialog.querySelector<HTMLButtonElement>('button[aria-label="Close dialog"]');
          const icon = closeButton?.querySelector('ng-icon');
          expect(icon?.getAttribute('aria-hidden')).toBe('true');
          expect(icon?.querySelector('svg')).toBeTruthy();
          closeButton?.click();
        } else if (method === 'cancel') {
          Array.from(dialog.querySelectorAll('button')).find(
            (button) => button.textContent?.trim() === 'Cancel',
          )?.click();
        } else if (method === 'escape') {
          dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        } else {
          dialog.dispatchEvent(new MouseEvent('pointerdown', { clientX: 100, clientY: 100, bubbles: true }));
          dialog.dispatchEvent(new MouseEvent('click', { clientX: 100, clientY: 100, bubbles: true }));
        }

        fixture.detectChanges();
        expect(dialog.classList.contains('closing')).toBe(true);
        expect(dialog.open).toBe(true);
        dialog.dispatchEvent(new Event('animationend'));
        fixture.detectChanges();
        expect(compiled.querySelector('dialog')).toBeNull();
        expect(compiled.querySelector('#record-employee-0001')).not.toBeNull();
      }
    }
  });
});
