import { Component, input, output } from '@angular/core';
import { SidebarLink, SidebarLinkItem } from './sidebar-link';

@Component({
  imports: [SidebarLink],
  selector: 'app-sidebar-dropdown',
  templateUrl: './sidebar-dropdown.html',
})
export class SidebarDropdown {
  readonly submenuId = input.required<string>();
  readonly label = input.required<string>();
  readonly icon = input.required<string>();
  readonly items = input.required<readonly SidebarLinkItem[]>();
  readonly expanded = input.required<boolean>();
  readonly transparent = input(false);
  readonly collapsed = input(false);
  readonly toggle = output<void>();
}
