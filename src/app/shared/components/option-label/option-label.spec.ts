import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { beforeEach, describe, expect, it } from 'vitest';
import { appIcons } from '../../../app.icons';
import { OptionLabel } from './option-label';

describe('OptionLabel', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [OptionLabel], providers: [provideIcons(appIcons)] });
  });

  it('indicates favorite and inactive options accessibly', () => {
    const fixture = TestBed.createComponent(OptionLabel);
    fixture.componentRef.setInput('label', 'Room One');
    fixture.componentRef.setInput('favorite', true);
    fixture.componentRef.setInput('inactive', true);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('Room One');
    expect(element.textContent).toContain('Favorite');
    expect(element.textContent).toContain('Inactive');
    expect(element.classList.contains('italic')).toBe(true);
    fixture.componentRef.setInput('inactive', false);
    fixture.componentRef.setInput('favorite', false);
    fixture.detectChanges();
    expect(element.textContent).not.toContain('Inactive');
    expect(element.textContent).not.toContain('Favorite');
  });
});
