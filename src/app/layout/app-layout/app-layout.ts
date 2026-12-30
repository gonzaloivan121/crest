import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet, Scroll } from '@angular/router';
import { filter } from 'rxjs';
import { NgIcon } from '@ng-icons/core';
import { AuthService } from '../../core/services/auth-service/auth.service';
import { Sidebar } from '../sidebar/sidebar';
import { SidebarBrand } from '../sidebar/sidebar-brand/sidebar-brand';
import { Topbar } from '../topbar/topbar';
import { SettingsService } from '../../features/settings/services/settings-service/settings.service';

function isDesktopViewport(): boolean {
  return typeof matchMedia !== 'function' || matchMedia('(min-width: 761px)').matches;
}

@Component({
  imports: [NgIcon, RouterOutlet, Sidebar, SidebarBrand, Topbar],
  host: { class: 'block h-full' },
  selector: 'app-layout',
  templateUrl: './app-layout.html',
})
export class AppLayout {
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  protected readonly auth = inject(AuthService);
  protected readonly sidebarOpen = signal(false);
  protected readonly settings = inject(SettingsService);
  private readonly desktop = signal(isDesktopViewport());
  protected readonly collapsed = computed(
    () => this.settings.settings().sidebarCollapsed && this.desktop(),
  );

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.closeSidebar());
    this.router.events
      .pipe(
        filter((event): event is Scroll => event instanceof Scroll),
        takeUntilDestroyed(),
      )
      .subscribe((event) => {
        if (!event.anchor || event.scrollBehavior === 'manual') return;
        const target = this.document.getElementById(event.anchor);
        if (target && this.document.querySelector('main')?.contains(target)) {
          target.scrollIntoView();
          target.focus({ preventScroll: true });
        }
      });
    if (typeof matchMedia === 'function') {
      const query = matchMedia('(min-width: 761px)');
      const update = () => this.desktop.set(query.matches);
      query.addEventListener('change', update);
      inject(DestroyRef).onDestroy(() => query.removeEventListener('change', update));
    }
  }

  protected toggleSidebar(): void {
    this.sidebarOpen.update((open) => !open);
  }

  protected toggleCollapsed(): void {
    this.settings.update({ sidebarCollapsed: !this.settings.settings().sidebarCollapsed });
  }

  protected signOut(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/login');
  }

  protected closeSidebar(): void {
    this.sidebarOpen.set(false);
  }
}
