import { Component, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import { AuthService } from '../../auth/auth.service';
import { EntityKind, entityLabels } from '../../domain/master-data';
import { SidebarBrand } from './sidebar-brand';
import { SidebarDropdown } from './sidebar-dropdown';
import { SidebarFooter } from './sidebar-footer';
import { SidebarLink, SidebarLinkItem } from './sidebar-link';
import { SidebarSeparator } from './sidebar-separator';

const masterDataMenuGroups = [
  {
    id: 'people-access',
    label: 'People & Access',
    icon: 'PA',
    kinds: ['employees', 'roles', 'permissions'],
  },
  {
    id: 'catalog',
    label: 'Product Catalog',
    icon: 'PC',
    kinds: ['items', 'categories'],
  },
  {
    id: 'cultivation',
    label: 'Cultivation',
    icon: 'CU',
    kinds: ['strains', 'plants', 'locations'],
  },
  {
    id: 'inventory',
    label: 'Inventory',
    icon: 'IN',
    kinds: ['tags', 'packages'],
  },
  {
    id: 'transportation',
    label: 'Transportation',
    icon: 'TR',
    kinds: ['drivers', 'vehicles', 'transports'],
  },
] as const satisfies readonly {
  readonly id: string;
  readonly label: string;
  readonly icon: string;
  readonly kinds: readonly EntityKind[];
}[];

@Component({
  imports: [SidebarBrand, SidebarDropdown, SidebarFooter, SidebarLink, SidebarSeparator],
  host: { class: 'block' },
  selector: 'app-sidebar',
  templateUrl: './sidebar.html',
})
export class Sidebar {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
  readonly open = input(false);
  protected readonly overviewItem: SidebarLinkItem = {
    label: 'Overview',
    url: '/',
    icon: 'OV',
    exact: true,
  };
  protected readonly masterDataGroups = computed(() =>
    masterDataMenuGroups.flatMap((group) => {
      const items = group.kinds
        .filter((kind) => this.auth.hasPermission(kind, 'Read'))
        .map((kind) => ({
          label: entityLabels[kind],
          url: `/workspace/${kind}`,
          ariaLabel: entityLabels[kind],
        }));
      return items.length > 0 ? [{ ...group, items }] : [];
    }),
  );
  protected readonly addressesItem: SidebarLinkItem = {
    label: entityLabels['addresses'],
    url: '/workspace/addresses',
    icon: 'AD',
    ariaLabel: entityLabels['addresses'],
  };
  protected readonly expandedGroups = signal<Readonly<Record<string, boolean>>>({});
  protected readonly canReadAddresses = computed(() => this.auth.hasPermission('addresses', 'Read'));
  protected readonly sidebarClasses = computed(() => {
    const mobileState = this.open()
      ? 'max-[760px]:visible max-[760px]:translate-x-0 max-[760px]:opacity-100'
      : 'max-[760px]:invisible max-[760px]:-translate-x-full max-[760px]:opacity-0';
    return `fixed left-0 top-0 z-50 flex h-screen w-64 flex-col overflow-hidden bg-[#15231d] px-4 py-6 text-[#e8eee9] transition-[translate,opacity,visibility] duration-300 ease-in-out motion-reduce:transition-none max-[760px]:h-dvh max-[760px]:w-[85vw] max-[760px]:max-w-80 ${mobileState}`;
  });

  protected groupExpanded(group: (typeof masterDataMenuGroups)[number]): boolean {
    const manuallyExpanded = this.expandedGroups()[group.id];
    if (manuallyExpanded !== undefined) {
      return manuallyExpanded;
    }

    const currentPath = this.currentUrl().split(/[?#]/, 1)[0];
    return group.kinds.some(
      (kind) =>
        this.auth.hasPermission(kind, 'Read') &&
        (currentPath === `/workspace/${kind}` ||
          currentPath.startsWith(`/workspace/${kind}/`)),
    );
  }

  protected toggleGroup(group: (typeof masterDataMenuGroups)[number]): void {
    const nextExpanded = !this.groupExpanded(group);
    this.expandedGroups.update((expanded) => ({ ...expanded, [group.id]: nextExpanded }));
  }
}
