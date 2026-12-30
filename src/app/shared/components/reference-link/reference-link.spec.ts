import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ReferenceLink } from './reference-link';

@Component({ template: '' })
class TargetPage {}

describe('ReferenceLink', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ReferenceLink],
      providers: [provideRouter([{ path: 'workspace/:kind/:id', component: TargetPage }])],
    });
  });

  it('renders the link and shows grouped preview details', () => {
    const fixture = TestBed.createComponent(ReferenceLink);
    fixture.componentRef.setInput('kind', 'locations');
    fixture.componentRef.setInput('recordId', 'room-1');
    fixture.componentRef.setInput('label', 'Room One');
    fixture.componentRef.setInput('descriptionId', 'room-description');
    fixture.componentRef.setInput('preview', {
      label: 'Room One',
      fields: [
        { label: 'Contacts', value: 'Alex' },
        { label: 'Contacts', value: 'Jordan', continuation: true },
      ],
    });
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const link = element.querySelector<HTMLAnchorElement>('a')!;
    expect(link.getAttribute('href')).toBe('/workspace/locations/room-1');
    expect(link.getAttribute('aria-describedby')).toBe('room-description');
    expect(element.querySelector('#room-description')?.textContent).toContain(
      'Contacts: Alex, Jordan',
    );
    link.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
    fixture.detectChanges();
    expect(element.querySelector('dl')?.textContent).toContain('Alex');
    expect(element.querySelector('dl')?.textContent).toContain('Jordan');
    link.focus();
    link.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();
    expect(element.querySelector('dl')).toBeNull();
  });

  it('emits navigation for an ordinary link click', async () => {
    const fixture = TestBed.createComponent(ReferenceLink);
    fixture.componentRef.setInput('kind', 'locations');
    fixture.componentRef.setInput('recordId', 'room-1');
    fixture.componentRef.setInput('label', 'Room One');
    fixture.componentRef.setInput('descriptionId', 'room-description');
    fixture.componentRef.setInput('preview', { label: 'Room One', fields: [] });
    const navigated = vi.fn();
    fixture.componentInstance.navigated.subscribe(navigated);
    fixture.detectChanges();
    (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>('a')!.click();
    await fixture.whenStable();

    expect(navigated).toHaveBeenCalledOnce();
  });
});
