import { Component, computed, input, output } from '@angular/core';

@Component({
  selector: 'app-sidebar-user',
  templateUrl: './sidebar-user.html',
})
export class SidebarUser {
  readonly name = input.required<string>();
  readonly role = input('');
  readonly compact = input(false);
  readonly signOut = output<void>();
  protected readonly initials = computed(() =>
    this.name()
      .split(/\s+/)
      .filter((part) => part.length > 0)
      .slice(0, 2)
      .map((part) => part[0].toLocaleUpperCase())
      .join(''),
  );
}
