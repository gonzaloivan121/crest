import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { beforeEach, describe, expect, it } from 'vitest';
import { appIcons } from '../../../app.icons';
import { SidebarLink } from './sidebar-link';

describe('SidebarLink', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [SidebarLink],
      providers: [provideRouter([]), provideIcons(appIcons)],
    }),
  );

  it('provides an accessible label for a collapsed navigation link', () => {
    const fixture = TestBed.createComponent(SidebarLink);
    fixture.componentRef.setInput('item', {
      label: 'Packages',
      url: '/workspace/packages',
      icon: 'lucidePackage',
    });
    fixture.componentRef.setInput('collapsed', true);
    fixture.detectChanges();
    const link = (fixture.nativeElement as HTMLElement).querySelector('a')!;

    expect(link.getAttribute('aria-label')).toBe('Packages');
    expect(link.getAttribute('title')).toBe('Packages');
    expect(link.textContent).not.toContain('Packages');
  });
});
