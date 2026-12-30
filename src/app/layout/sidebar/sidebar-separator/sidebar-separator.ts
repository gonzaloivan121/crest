import { Component, input } from '@angular/core';

@Component({
  selector: 'app-sidebar-separator',
  templateUrl: './sidebar-separator.html',
})
export class SidebarSeparator {
  readonly label = input.required<string>();
  readonly collapsed = input(false);
}
