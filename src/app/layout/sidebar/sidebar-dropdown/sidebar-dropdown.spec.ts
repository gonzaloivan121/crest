import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appIcons } from '../../../app.icons';
import { SidebarDropdown } from './sidebar-dropdown';

describe('SidebarDropdown', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [SidebarDropdown],
      providers: [provideIcons(appIcons), provideRouter([])],
    }),
  );

  it('exposes expanded state and emits when its group is toggled', () => {
    const fixture = TestBed.createComponent(SidebarDropdown);
    fixture.componentRef.setInput('submenuId', 'inventory-links');
    fixture.componentRef.setInput('label', 'Inventory');
    fixture.componentRef.setInput('icon', 'lucideBoxes');
    fixture.componentRef.setInput('items', [{ label: 'Packages', url: '/workspace/packages' }]);
    fixture.componentRef.setInput('expanded', true);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const toggle = vi.fn();
    fixture.componentInstance.toggle.subscribe(toggle);
    const button = element.querySelector('button')!;

    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(element.querySelector('#inventory-links')?.hasAttribute('inert')).toBe(false);
    button.click();
    expect(toggle).toHaveBeenCalledOnce();
  });
});
