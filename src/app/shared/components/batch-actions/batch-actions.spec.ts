import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appIcons } from '../../../app.icons';
import { BatchActions } from './batch-actions';

describe('BatchActions', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [BatchActions],
      providers: [provideIcons(appIcons)],
    });
  });

  it('exports the chosen format and closes its menu', () => {
    const fixture = TestBed.createComponent(BatchActions);
    fixture.componentRef.setInput('selectedCount', 2);
    const exported = vi.fn();
    fixture.componentInstance.exportSelected.subscribe(exported);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const trigger = element.querySelector<HTMLButtonElement>('button[aria-haspopup="menu"]')!;
    trigger.click();
    fixture.detectChanges();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    element
      .querySelector<HTMLButtonElement>('button[aria-label="Export selected rows as CSV"]')!
      .click();
    fixture.detectChanges();

    expect(exported).toHaveBeenCalledWith('csv');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(element.querySelector('[role="menu"]')).toBeNull();
  });

  it('restricts status actions and emits permitted deletion', () => {
    const fixture = TestBed.createComponent(BatchActions);
    fixture.componentRef.setInput('selectedCount', 1);
    fixture.componentRef.setInput('showStatusActions', true);
    fixture.componentRef.setInput('selfSelected', true);
    fixture.componentRef.setInput('canDelete', true);
    const deleted = vi.fn();
    fixture.componentInstance.deleteSelected.subscribe(deleted);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const buttons = Array.from(element.querySelectorAll('button'));

    expect(buttons.find((button) => button.textContent?.trim() === 'Deactivate')?.disabled).toBe(
      true,
    );
    expect(element.textContent).toContain('Your own profile cannot be deactivated.');
    buttons.find((button) => button.textContent?.trim() === 'Delete')!.click();
    expect(deleted).toHaveBeenCalledOnce();
  });
});
