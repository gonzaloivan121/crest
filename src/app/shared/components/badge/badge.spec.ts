import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { Badge } from './badge';

@Component({
  imports: [Badge],
  template: '<app-badge [tone]="tone()">Ready</app-badge>',
})
class BadgeHost {
  readonly tone = signal<'success' | 'error' | 'warning' | 'info' | 'neutral'>('neutral');
}

describe('Badge', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [BadgeHost] });
  });

  it('renders its content with the selected semantic tone', () => {
    const fixture = TestBed.createComponent(BadgeHost);
    fixture.detectChanges();
    const badge = (fixture.nativeElement as HTMLElement).querySelector('app-badge span')!;
    expect(badge.textContent).toContain('Ready');
    expect(badge.className).toContain('bg-[#f1f5f9]');

    fixture.componentInstance.tone.set('error');
    fixture.detectChanges();
    expect(badge.className).toContain('text-[#991b1b]');
  });
});
