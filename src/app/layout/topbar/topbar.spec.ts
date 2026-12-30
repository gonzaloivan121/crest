import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { Topbar } from './topbar';

describe('Topbar', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [Topbar] }));

  it('shows the configured region and environment', () => {
    const fixture = TestBed.createComponent(Topbar);
    fixture.componentRef.setInput('region', 'New York');
    fixture.componentRef.setInput('environment', 'Preview');
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent;

    expect(text).toContain('New York');
    expect(text).toContain('Preview');
  });
});
