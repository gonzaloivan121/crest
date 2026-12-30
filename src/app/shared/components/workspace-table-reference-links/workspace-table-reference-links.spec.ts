import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { WorkspaceTableReferenceLinks } from './workspace-table-reference-links';

describe('WorkspaceTableReferenceLinks', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [WorkspaceTableReferenceLinks],
      providers: [provideRouter([])],
    });
  });

  it('renders labeled links and unique descriptions for each reference', () => {
    const fixture = TestBed.createComponent(WorkspaceTableReferenceLinks);
    fixture.componentRef.setInput('recordId', 'record-1');
    fixture.componentRef.setInput('columnKey', 'locationId');
    fixture.componentRef.setInput('references', [
      { kind: 'locations', id: 'loc-1', preview: { label: 'Room One', fields: [] } },
      { kind: 'locations', id: 'loc-2', preview: { label: 'Room Two', fields: [] } },
    ]);
    fixture.componentRef.setInput('valueLabels', { locationId: { 'loc-1': 'Room One' } });
    fixture.detectChanges();
    const links = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLAnchorElement>('a');

    expect(links).toHaveLength(2);
    expect(links[0].textContent).toContain('Room One');
    expect(links[1].textContent).toContain('loc-2');
    expect(links[0].getAttribute('href')).toBe('/workspace/locations/loc-1');
    expect(links[0].getAttribute('aria-describedby')).toBe('reference-preview-record-1-locationId');
    expect(links[1].getAttribute('aria-describedby')).toBe(
      'reference-preview-record-1-locationId-1',
    );
  });
});
