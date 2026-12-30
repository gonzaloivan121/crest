import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PageHeader } from './page-header';

describe('PageHeader', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [PageHeader], providers: [provideRouter([])] });
  });

  it('emits an action or renders a link depending on its inputs', () => {
    const fixture = TestBed.createComponent(PageHeader);
    fixture.componentRef.setInput('eyebrow', 'WORKSPACE');
    fixture.componentRef.setInput('title', 'Locations');
    fixture.componentRef.setInput('description', 'Manage locations.');
    fixture.componentRef.setInput('actionLabel', 'Add location');
    const action = vi.fn();
    fixture.componentInstance.action.subscribe(action);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('h1')?.textContent).toContain('Locations');
    element.querySelector<HTMLButtonElement>('button')!.click();
    expect(action).toHaveBeenCalledOnce();
    fixture.componentRef.setInput('actionLink', '/map');
    fixture.detectChanges();
    expect(element.querySelector('button')).toBeNull();
    expect(element.querySelector('a')?.getAttribute('href')).toBe('/map');
  });
});
