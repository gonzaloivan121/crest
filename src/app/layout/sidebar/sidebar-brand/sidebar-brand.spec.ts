import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { SidebarBrand } from './sidebar-brand';

describe('SidebarBrand', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({ imports: [SidebarBrand], providers: [provideRouter([])] }),
  );

  it('hides the brand wordmark when collapsed', () => {
    const fixture = TestBed.createComponent(SidebarBrand);
    fixture.componentRef.setInput('collapsed', true);
    fixture.detectChanges();

    expect(
      (fixture.nativeElement as HTMLElement).querySelector('a')?.getAttribute('aria-label'),
    ).toBe('CREST operations home');
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain(
      'Regulatory operations',
    );
  });
});
