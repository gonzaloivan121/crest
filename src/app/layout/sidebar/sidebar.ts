import { Component, computed, input, signal } from '@angular/core';
import { entityLabels, navigationEntityKinds } from '../../domain/master-data';
import { SidebarBrand } from './sidebar-brand';
import { SidebarDropdown } from './sidebar-dropdown';
import { SidebarFooter } from './sidebar-footer';
import { SidebarLink, SidebarLinkItem } from './sidebar-link';
import { SidebarSeparator } from './sidebar-separator';

@Component({
  imports: [SidebarBrand, SidebarDropdown, SidebarFooter, SidebarLink, SidebarSeparator],
  host: { class: 'block' },
  selector: 'app-sidebar',
  templateUrl: './sidebar.html',
})
export class Sidebar {
  readonly open = input(false);
  protected readonly overviewItem: SidebarLinkItem = {
    label: 'Overview',
    url: '/',
    icon: 'OV',
    exact: true,
  };
  protected readonly masterDataItems = navigationEntityKinds.map((kind) => ({
    label: entityLabels[kind],
    url: `/workspace/${kind}`,
    icon: entityLabels[kind].slice(0, 2).toUpperCase(),
    ariaLabel: entityLabels[kind],
  }));
  protected readonly transportItems: readonly SidebarLinkItem[] = [
    { label: 'Vehicles', url: '/workspace/vehicles' },
    { label: 'Drivers', url: '/workspace/drivers' },
  ];
  protected readonly transportsItem: SidebarLinkItem = {
    label: entityLabels['transports'],
    url: '/workspace/transports',
    icon: 'TM',
    ariaLabel: entityLabels['transports'],
  };
  protected readonly transportersExpanded = signal(true);
  protected readonly sidebarClasses = computed(() => {
    const mobileState = this.open()
      ? 'max-[760px]:visible max-[760px]:translate-x-0 max-[760px]:opacity-100'
      : 'max-[760px]:invisible max-[760px]:-translate-x-full max-[760px]:opacity-0';
    return `fixed left-0 top-0 z-50 flex h-screen w-64 flex-col overflow-hidden bg-[#15231d] px-4 py-6 text-[#e8eee9] transition-[translate,opacity,visibility] duration-300 ease-in-out motion-reduce:transition-none max-[760px]:h-dvh max-[760px]:w-[85vw] max-[760px]:max-w-80 ${mobileState}`;
  });

  protected toggleTransporters(): void {
    this.transportersExpanded.update((expanded) => !expanded);
  }
}
