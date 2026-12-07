import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { Sidebar } from './sidebar/sidebar';
import { SidebarBrand } from './sidebar/sidebar-brand';
import { Topbar } from './topbar/topbar';

@Component({
  imports: [RouterOutlet, Sidebar, SidebarBrand, Topbar],
  host: { class: 'block h-full' },
  selector: 'app-layout',
  templateUrl: './app-layout.html',
})
export class AppLayout {
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);
  protected readonly sidebarOpen = signal(false);

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.closeSidebar());
  }

  protected toggleSidebar(): void {
    this.sidebarOpen.update((open) => !open);
  }

  protected closeSidebar(): void {
    this.sidebarOpen.set(false);
  }
}
