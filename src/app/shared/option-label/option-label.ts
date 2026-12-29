import { Component, input } from '@angular/core';

@Component({
  host: {
    class: 'flex min-w-0 items-center justify-between gap-2',
    '[class.italic]': 'inactive()',
    '[class.text-[#626b65]]': 'inactive()',
  },
  selector: 'app-option-label',
  template: `
    <span class="truncate">{{ label() }}</span>
    @if (inactive()) {
      <span class="shrink-0 rounded-full border border-[#cbd1cd] bg-[#eceeed] px-1.5 text-[0.65rem] font-semibold uppercase not-italic tracking-wide text-[#4f5953]">
        Inactive
      </span>
    }
  `,
})
export class OptionLabel {
  readonly label = input.required<string>();
  readonly inactive = input<boolean | undefined>(false);
}
