import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { beforeEach, describe, expect, it } from 'vitest';
import { appIcons } from '../../../app.icons';
import { Accordion } from './accordion';

@Component({
  imports: [Accordion],
  template: '<app-accordion title="Details"><p>Hidden details</p></app-accordion>',
})
class AccordionHost {}

describe('Accordion', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AccordionHost],
      providers: [provideIcons(appIcons)],
    });
  });

  it('toggles expanded state and makes collapsed content inert', () => {
    const fixture = TestBed.createComponent(AccordionHost);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const button = element.querySelector('button')!;
    const panel = element.querySelector('[inert]')!;
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(panel.hasAttribute('inert')).toBe(true);

    button.click();
    fixture.detectChanges();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(element.querySelector('[inert]')).toBeNull();
    expect(element.textContent).toContain('Hidden details');
  });
});
