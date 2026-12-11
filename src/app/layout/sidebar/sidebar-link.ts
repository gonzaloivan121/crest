import { Component, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

export interface SidebarLinkItem {
  readonly label: string;
  readonly url: string;
  readonly icon?: string;
  readonly exact?: boolean;
  readonly ariaLabel?: string;
}

@Component({
  imports: [RouterLink, RouterLinkActive],
  selector: 'app-sidebar-link',
  templateUrl: './sidebar-link.html',
})
export class SidebarLink {
  readonly item = input.required<SidebarLinkItem>();
  readonly transparent = input(false);
  readonly collapsed = input(false);
}
