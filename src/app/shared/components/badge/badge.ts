import { Component, input } from '@angular/core';

export type BadgeTone = 'success' | 'error' | 'warning' | 'info' | 'neutral';

@Component({
  selector: 'app-badge',
  templateUrl: './badge.html',
})
export class Badge {
  readonly tone = input<BadgeTone>('neutral');

  protected readonly toneClasses: Readonly<Record<BadgeTone, string>> = {
    success: 'bg-[#dcfce7] text-[#166534]',
    error: 'bg-[#fee2e2] text-[#991b1b]',
    warning: 'bg-[#fef3c7] text-[#92400e]',
    info: 'bg-[#dbeafe] text-[#1e40af]',
    neutral: 'bg-[#f1f5f9] text-[#334155]',
  };
}
