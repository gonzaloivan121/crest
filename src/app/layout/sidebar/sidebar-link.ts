import { Component, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { AppIconName } from '../../app.icons';

export interface SidebarLinkItem {
  readonly label: string;
  readonly url: string;
  readonly icon?: AppIconName;
  readonly exact?: boolean;
  readonly ariaLabel?: string;
}

@Component({
  imports: [NgIcon, RouterLink, RouterLinkActive],
  selector: 'app-sidebar-link',
  templateUrl: './sidebar-link.html',
})
export class SidebarLink {
  readonly item = input.required<SidebarLinkItem>();
  readonly transparent = input(false);
  readonly collapsed = input(false);
}
