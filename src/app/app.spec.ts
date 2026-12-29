import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NgIcon } from '@ng-icons/core';
import { App } from './app';
import { appConfig } from './app.config';
import { setupAppTest } from './testing/app-test-setup';

describe('App', () => {
  setupAppTest();

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  @Component({
    imports: [NgIcon],
    template: `<ng-icon [name]="name()" aria-hidden="true" />`,
  })
  class IconHost {
    readonly name = signal('lucideMenu');
  }

  describe('application icon registration', () => {
    it('renders and updates named icons using app-level providers', async () => {
      await TestBed.configureTestingModule({
        imports: [IconHost],
        providers: appConfig.providers,
      }).compileComponents();
      const fixture = TestBed.createComponent(IconHost);
      await fixture.whenStable();
      const icon = (fixture.nativeElement as HTMLElement).querySelector('ng-icon');
      const firstSvg = icon?.querySelector('svg');
      expect(firstSvg).toBeTruthy();
      expect(icon?.getAttribute('aria-hidden')).toBe('true');

      fixture.componentInstance.name.set('lucideX');
      await fixture.whenStable();
      expect(icon?.querySelector('svg')).toBeTruthy();
      expect(icon?.querySelector('svg')).not.toBe(firstSvg);
    });
  });
});
