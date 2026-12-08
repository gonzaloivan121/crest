import { Component, input } from '@angular/core';
import { Badge } from '../../shared/badge/badge';

@Component({
  imports: [Badge],
  selector: 'app-sidebar-footer',
  templateUrl: './sidebar-footer.html',
})
export class SidebarFooter {
  readonly collapsed = input(false);
}
