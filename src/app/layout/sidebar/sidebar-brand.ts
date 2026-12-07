import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink],
  selector: 'app-sidebar-brand',
  templateUrl: './sidebar-brand.html',
})
export class SidebarBrand {
  readonly compact = input(false);
  readonly collapsed = input(false);
}
