import { Component, input } from '@angular/core';

@Component({
  host: { class: 'sticky top-0 z-30 block shrink-0' },
  selector: 'app-topbar',
  templateUrl: './topbar.html',
})
export class Topbar {
  readonly region = input('New Jersey');
  readonly environment = input('Local demo data');
}

