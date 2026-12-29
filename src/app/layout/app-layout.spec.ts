import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { vi } from 'vitest';
import { App } from '../app';
import { SettingsService } from '../features/settings/settings.service';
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
    const menuIcon = menuButton.querySelector('ng-icon svg');
    expect(menuIcon).toBeTruthy();
    menuButton.click();
    fixture.detectChanges();

    expect(menuButton.getAttribute('aria-expanded')).toBe('true');
    expect(menuButton.querySelector('ng-icon svg')).not.toBe(menuIcon);
    expect(sidebar?.className).toContain('max-[760px]:translate-x-0');
    expect(sidebar?.className).toContain('transition-[translate,opacity,visibility,width]');
    expect(compiled.querySelector('button.fixed.inset-0')).not.toBeNull();

    menuButton.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();

    expect(menuButton.getAttribute('aria-expanded')).toBe('false');
    expect(sidebar?.className).toContain('max-[760px]:-translate-x-full');
  });

  it('scrolls and focuses help fragments, including repeated links', async () => {
    const host = document.createElement('app-root');
    document.body.appendChild(host);
    const app = TestBed.inject(ApplicationRef).bootstrap(App, host);
    try {
      app.changeDetectorRef.detectChanges();
      await TestBed.inject(Router).navigateByUrl('/help');
      app.changeDetectorRef.detectChanges();

      const target = host.querySelector<HTMLElement>('#workspace-guide');
      const link = host.querySelector<HTMLAnchorElement>('nav[aria-label="Help topics"] a[href="/help#workspace-guide"]');
      expect(target).not.toBeNull();
      expect(link).not.toBeNull();
      const scrollIntoView = vi.fn();
      Object.defineProperty(target, 'scrollIntoView', { value: scrollIntoView });

      link!.click();
      await expect.poll(() => scrollIntoView.mock.calls.length).toBe(1);
      expect(document.activeElement).toBe(target);

      link!.click();
      await expect.poll(() => scrollIntoView.mock.calls.length).toBe(2);
    } finally {
      app.destroy();
      host.remove();
    }
  });

  it('marks the layout when reduced motion is enabled', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const layout = (fixture.nativeElement as HTMLElement).querySelector('app-layout > div');
    expect(layout?.hasAttribute('data-reduce-motion')).toBe(false);

    TestBed.inject(SettingsService).update({ reduceMotion: true });
    fixture.detectChanges();
    expect(layout?.hasAttribute('data-reduce-motion')).toBe(true);
  });
});
