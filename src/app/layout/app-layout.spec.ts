import { TestBed } from '@angular/core/testing';
import { App } from '../app';
import { setupAppTest } from '../testing/app-test-setup';

describe('AppLayout integration', () => {
  setupAppTest();

  it('opens the mobile navigation drawer and closes it with Escape', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    const menuButton = compiled.querySelector(
      'button[aria-controls="main-navigation"]',
    ) as HTMLButtonElement;
    const sidebar = compiled.querySelector('#main-navigation');

    expect(menuButton.getAttribute('aria-expanded')).toBe('false');
    menuButton.click();
    fixture.detectChanges();

    expect(menuButton.getAttribute('aria-expanded')).toBe('true');
    expect(sidebar?.className).toContain('max-[760px]:translate-x-0');
    expect(sidebar?.className).toContain('transition-[translate,opacity,visibility,width]');
    expect(compiled.querySelector('button.fixed.inset-0')).not.toBeNull();

    menuButton.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();

    expect(menuButton.getAttribute('aria-expanded')).toBe('false');
    expect(sidebar?.className).toContain('max-[760px]:-translate-x-full');
  });
});
