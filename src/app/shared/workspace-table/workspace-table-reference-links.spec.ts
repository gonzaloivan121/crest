import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { WorkspaceTableReferenceLinks } from './workspace-table-reference-links';

describe('WorkspaceTableReferenceLinks', () => {
  it('renders labeled links with unique preview description ids', async () => {
    await TestBed.configureTestingModule({
      imports: [WorkspaceTableReferenceLinks],
      providers: [provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(WorkspaceTableReferenceLinks);
    fixture.componentRef.setInput('recordId', 'item-1');
    fixture.componentRef.setInput('columnKey', 'packageIds');
    fixture.componentRef.setInput('references', [
      { kind: 'packages', id: 'package-1', preview: { label: 'Package One', fields: [] } },
      { kind: 'packages', id: 'package-2', preview: { label: 'Package Two', fields: [] } },
    ]);
    fixture.componentRef.setInput('valueLabels', {
      packageIds: { 'package-1': 'PKG-001', 'package-2': 'PKG-002' },
    });
    fixture.detectChanges();

    const links = fixture.nativeElement.querySelectorAll(
      'app-reference-link a[aria-haspopup="dialog"]',
    ) as NodeListOf<HTMLAnchorElement>;
    expect(Array.from(links).map((link) => link.textContent?.trim()))
      .toEqual(['PKG-001', 'PKG-002']);
    expect(Array.from(links).map((link) => link.getAttribute('aria-describedby')))
      .toEqual(['reference-preview-item-1-packageIds', 'reference-preview-item-1-packageIds-1']);
    expect(Array.from(links).map((link) => link.getAttribute('href')))
      .toEqual(['/workspace/packages/package-1', '/workspace/packages/package-2']);
  });
});
