import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { SidebarSeparator } from './sidebar-separator';

describe('SidebarSeparator', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [SidebarSeparator] }));

  it('switches from a titled group heading to a compact separator', () => {
    const fixture = TestBed.createComponent(SidebarSeparator);
    fixture.componentRef.setInput('label', 'Inventory');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Inventory');

    fixture.componentRef.setInput('collapsed', true);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('hr')).not.toBeNull();
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Inventory');
  });
});
