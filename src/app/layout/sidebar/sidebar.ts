import { Component, computed, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import { NgIcon } from '@ng-icons/core';
import { AppIconName } from '../../app.icons';
import { AuthService } from '../../core/services/auth-service/auth.service';
import { ProfileService } from '../../features/settings/services/profile-service/profile.service';
import { EntityKind, entityLabels } from '../../domain/master-data';
import { SidebarBrand } from './sidebar-brand/sidebar-brand';
import { SidebarDropdown } from './sidebar-dropdown/sidebar-dropdown';
import { SidebarLink, SidebarLinkItem } from './sidebar-link/sidebar-link';
import { SidebarSeparator } from './sidebar-separator/sidebar-separator';
import { SidebarUser } from './sidebar-user/sidebar-user';

const entityIcons = {
  employees: 'lucideUsers',
  roles: 'lucideShieldCheck',
  permissions: 'lucideKeyRound',
  addresses: 'lucideMapPin',
  drivers: 'lucideUserRound',
  vehicles: 'lucideCar',
  categories: 'lucideFolders',
  items: 'lucideBox',
  strains: 'lucideLeaf',
  plants: 'lucideSprout',
  locations: 'lucideWarehouse',
  tags: 'lucideTag',
  packages: 'lucidePackage',
  transports: 'lucideTruck',
  harvests: 'lucideWheat',
} as const satisfies Readonly<Record<EntityKind, AppIconName>>;

const masterDataMenuGroups = [
  {
    id: 'people-access',
    label: 'People & Access',
    icon: 'lucideUsers',
    kinds: ['employees', 'roles', 'permissions'],
  },
  {
    id: 'catalog',
    label: 'Product Catalog',
    icon: 'lucideFolders',
    kinds: ['items', 'categories'],
  },
  {
    id: 'cultivation',
    label: 'Cultivation',
    icon: 'lucideSprout',
    kinds: ['strains', 'plants', 'locations'],
  },
  {
    id: 'inventory',
    label: 'Inventory',
    icon: 'lucideBoxes',
    kinds: ['tags', 'packages', 'harvests'],
  },
  {
    id: 'transportation',
    label: 'Transportation',
    icon: 'lucideTruck',
    kinds: ['drivers', 'vehicles', 'transports'],
  },
] as const satisfies readonly {
  readonly id: string;
  readonly label: string;
  readonly icon: AppIconName;
  readonly kinds: readonly EntityKind[];
}[];

@Component({
  imports: [NgIcon, SidebarBrand, SidebarDropdown, SidebarLink, SidebarSeparator, SidebarUser],
  host: { class: 'block' },
  selector: 'app-sidebar',
  templateUrl: './sidebar.html',
})
export class Sidebar {
  private readonly router = inject(Router);
  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
  protected readonly auth = inject(AuthService);
  protected readonly profile = inject(ProfileService);
  readonly open = input(false);
  readonly collapsed = input(false);
  readonly toggleCollapsed = output<void>();
  readonly signOut = output<void>();
  protected readonly overviewItem: SidebarLinkItem = {
    label: 'Overview',
    url: '/',
    icon: 'lucideLayoutDashboard',
    exact: true,
  };
  protected readonly mapItem: SidebarLinkItem = {
    label: 'Location Map',
    url: '/map',
    icon: 'lucideMap',
  };
  protected readonly helpItem: SidebarLinkItem = {
    label: 'Help',
    url: '/help',
    icon: 'lucideCircleHelp',
  };
  protected readonly settingsItem: SidebarLinkItem = {
    label: 'Settings',
    url: '/settings',
    icon: 'lucideSettings',
  };
  protected readonly masterDataGroups = computed(() =>
    masterDataMenuGroups.flatMap((group) => {
      const items = group.kinds
        .filter((kind) => this.auth.hasPermission(kind, 'Read'))
        .map((kind) => ({
          icon: entityIcons[kind],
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
    icon: entityIcons.addresses,
    ariaLabel: entityLabels['addresses'],
  };
  protected readonly expandedGroups = signal<Readonly<Record<string, boolean>>>({});
  protected readonly canReadLocations = computed(() =>
    this.auth.hasPermission('locations', 'Read'),
  );
  protected readonly canReadAddresses = computed(() =>
    this.auth.hasPermission('addresses', 'Read'),
  );
  protected readonly sidebarClasses = computed(() => {
    const mobileState = this.open()
      ? 'max-[760px]:visible max-[760px]:translate-x-0 max-[760px]:opacity-100'
      : 'max-[760px]:invisible max-[760px]:-translate-x-full max-[760px]:opacity-0';
    const width = this.collapsed() ? 'w-18' : 'w-80';
    return `fixed left-0 top-0 z-50 flex h-screen ${width} flex-col overflow-hidden bg-[#15231d] p-3 text-[#e8eee9] transition-[translate,opacity,visibility,width] duration-300 ease-in-out motion-reduce:transition-none max-[760px]:h-dvh max-[760px]:w-[85vw] max-[760px]:max-w-80 ${mobileState}`;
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
        (currentPath === `/workspace/${kind}` || currentPath.startsWith(`/workspace/${kind}/`)),
    );
  }

  protected toggleGroup(group: (typeof masterDataMenuGroups)[number]): void {
    const wasCollapsed = this.collapsed();
    if (wasCollapsed) {
      this.toggleCollapsed.emit();
    }
    const nextExpanded = wasCollapsed ? true : !this.groupExpanded(group);
    this.expandedGroups.update((expanded) => ({ ...expanded, [group.id]: nextExpanded }));
  }
}
