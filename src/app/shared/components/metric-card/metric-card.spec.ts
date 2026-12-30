import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { MetricCard } from './metric-card';

describe('MetricCard', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [MetricCard] });
  });

  it('renders metric details and reflects the selected tone', () => {
    const fixture = TestBed.createComponent(MetricCard);
    fixture.componentRef.setInput('label', 'Active packages');
    fixture.componentRef.setInput('value', 12);
    fixture.componentRef.setInput('detail', 'Across 4 locations');
    fixture.componentRef.setInput('tone', 'amber');
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('Active packages');
    expect(element.querySelector('strong')?.textContent).toBe('12');
    expect(element.textContent).toContain('Across 4 locations');
    expect(element.querySelector('[aria-hidden="true"]')?.className).toContain('bg-amber-500');
  });
});
