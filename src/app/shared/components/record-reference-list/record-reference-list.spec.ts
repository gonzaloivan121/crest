import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ReferenceLink } from '../reference-link/reference-link';
import { RecordReferenceList } from './record-reference-list';

describe('RecordReferenceList', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [RecordReferenceList],
      providers: [provideRouter([])],
    });
  });

  it('renders references and forwards navigation events', () => {
    const fixture = TestBed.createComponent(RecordReferenceList);
    fixture.componentRef.setInput('kind', 'locations');
    fixture.componentRef.setInput('idPrefix', 'references');
    fixture.componentRef.setInput('label', 'Locations');
    fixture.componentRef.setInput('records', [
      { id: 'one', preview: { label: 'Room One', fields: [] } },
      { id: 'two', preview: { label: 'Room Two', fields: [] } },
    ]);
    const navigated = vi.fn();
    fixture.componentInstance.navigated.subscribe(navigated);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('ul')?.getAttribute('aria-label')).toBe('Locations');
    expect(element.querySelectorAll('li')).toHaveLength(2);
    expect(element.textContent).toContain('Room One');
    fixture.debugElement.query(By.directive(ReferenceLink)).componentInstance.navigated.emit();
    expect(navigated).toHaveBeenCalledOnce();
  });
});
