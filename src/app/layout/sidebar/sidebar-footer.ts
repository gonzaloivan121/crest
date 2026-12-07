import { Component, input } from '@angular/core';

@Component({
  selector: 'app-sidebar-footer',
  templateUrl: './sidebar-footer.html',
})
export class SidebarFooter {
  readonly collapsed = input(false);
}
