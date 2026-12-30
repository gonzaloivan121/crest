import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { UserAvatar } from './user-avatar';

describe('UserAvatar', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [UserAvatar] });
  });

  it('uses initials without a photo and displays the supplied image when present', () => {
    const fixture = TestBed.createComponent(UserAvatar);
    fixture.componentRef.setInput('name', ' Alex  Jones ');
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent?.trim()).toBe('AJ');
    expect(element.querySelector('img')).toBeNull();

    fixture.componentRef.setInput('photo', 'data:image/png;base64,example');
    fixture.detectChanges();
    expect(element.querySelector('img')?.getAttribute('src')).toBe('data:image/png;base64,example');
    expect(element.querySelector('img')?.getAttribute('alt')).toBe('Profile avatar');
  });
});
