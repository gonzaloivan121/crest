import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-user-avatar',
  host: {
    class:
      'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#dceee1] font-semibold text-[#245c3b]',
    'aria-hidden': 'true',
  },
  templateUrl: './user-avatar.html',
})
export class UserAvatar {
  readonly name = input.required<string>();
  readonly photo = input<string | null>(null);
  protected readonly initials = computed(() =>
    this.name()
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toLocaleUpperCase())
      .join(''),
  );
}
