import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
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
    const fixture = TestBed.createComponent(AccordionHost);
    await fixture.whenStable();
    const disclosures = fixture.nativeElement.querySelectorAll('details') as NodeListOf<HTMLDetailsElement>;
    const firstSummary = disclosures[0].querySelector('summary')!;
    const secondSummary = disclosures[1].querySelector('summary')!;

    expect(firstSummary.textContent).toContain('First question');
    expect(disclosures[0].textContent).toContain('First answer');
    expect(disclosures[0].open).toBe(false);
    expect(disclosures[1].open).toBe(false);

    firstSummary.click();
    expect(disclosures[0].open).toBe(true);
    expect(disclosures[1].open).toBe(false);
    secondSummary.click();
    expect(disclosures[0].open).toBe(true);
    expect(disclosures[1].open).toBe(true);
    firstSummary.click();
    expect(disclosures[0].open).toBe(false);
    expect(disclosures[1].open).toBe(true);
  });
});
