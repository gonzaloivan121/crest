import { Component, input, output } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { UserAvatar } from '../../../shared/components/user-avatar/user-avatar';

@Component({
  imports: [NgIcon, UserAvatar],
  selector: 'app-sidebar-user',
  templateUrl: './sidebar-user.html',
})
export class SidebarUser {
  readonly name = input.required<string>();
  readonly role = input('');
  readonly compact = input(false);
  readonly photo = input<string | null>(null);
  readonly signOut = output<void>();
}
