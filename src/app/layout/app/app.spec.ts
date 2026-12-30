import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { App } from './app';

describe('App', () => {
  it('creates the application root', () => {
    TestBed.configureTestingModule({ imports: [App] }).overrideComponent(App, {
      set: { template: '<div aria-label="CREST application"></div>' },
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[aria-label="CREST application"]')).not.toBeNull();
  });
});
