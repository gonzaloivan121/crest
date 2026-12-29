import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { appIcons } from '../../app.icons';
import { Accordion } from './accordion';

@Component({
  imports: [Accordion],
  template: `
    <app-accordion title="First question"><p>First answer</p></app-accordion>
    <app-accordion title="Second question"><p>Second answer</p></app-accordion>
  `,
})
class AccordionHost {}

describe('Accordion', () => {
  it('discloses projected content independently using native controls', async () => {
    TestBed.configureTestingModule({ providers: [provideIcons(appIcons)] });
    const fixture = TestBed.createComponent(AccordionHost);
    await fixture.whenStable();
    const disclosures = Array.from(fixture.nativeElement.querySelectorAll('app-accordion button')) as HTMLButtonElement[];
    const [firstButton, secondButton] = disclosures;

    expect(firstButton.textContent).toContain('First question');
    expect(fixture.nativeElement.textContent).toContain('First answer');
    expect(firstButton.getAttribute('aria-expanded')).toBe('false');
    expect(secondButton.getAttribute('aria-expanded')).toBe('false');

    firstButton.click();
    await fixture.whenStable();
    expect(firstButton.getAttribute('aria-expanded')).toBe('true');
    expect(secondButton.getAttribute('aria-expanded')).toBe('false');
    secondButton.click();
    await fixture.whenStable();
    expect(firstButton.getAttribute('aria-expanded')).toBe('true');
    expect(secondButton.getAttribute('aria-expanded')).toBe('true');
    firstButton.click();
    await fixture.whenStable();
    expect(firstButton.getAttribute('aria-expanded')).toBe('false');
    expect(secondButton.getAttribute('aria-expanded')).toBe('true');
  });
});
