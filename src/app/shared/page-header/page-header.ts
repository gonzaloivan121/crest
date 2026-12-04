import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink],
  selector: 'app-page-header',
  templateUrl: './page-header.html',
})
export class PageHeader {
  readonly eyebrow = input.required<string>();
  readonly title = input.required<string>();
  readonly description = input.required<string>();
  readonly titleId = input('page-title');
  readonly actionLabel = input('');
  readonly actionLink = input<string | null>(null);
  readonly action = output<void>();
}
