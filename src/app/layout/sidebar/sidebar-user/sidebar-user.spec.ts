import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appIcons } from '../../../app.icons';
import { SidebarUser } from './sidebar-user';

describe('SidebarUser', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({ imports: [SidebarUser], providers: [provideIcons(appIcons)] }),
  );

  it('renders the user identity and emits the sign-out request', () => {
    const fixture = TestBed.createComponent(SidebarUser);
    fixture.componentRef.setInput('name', 'Alex Employee');
    fixture.componentRef.setInput('role', 'Administrator');
    fixture.detectChanges();
    const signOut = vi.fn();
    fixture.componentInstance.signOut.subscribe(signOut);

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Alex Employee');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Administrator');
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button')!.click();
    expect(signOut).toHaveBeenCalledOnce();
  });
});
