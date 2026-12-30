import { Component, input } from '@angular/core';
import { NgIcon } from '@ng-icons/core';

@Component({
  host: {
    class: 'flex min-w-0 items-center justify-between gap-2',
    '[class.italic]': 'inactive()',
    '[class.text-[#626b65]]': 'inactive()',
  },
  imports: [NgIcon],
  selector: 'app-option-label',
  templateUrl: './option-label.html',
})
export class OptionLabel {
  readonly label = input.required<string>();
  readonly inactive = input<boolean | undefined>(false);
  readonly favorite = input<boolean | undefined>(false);
}
