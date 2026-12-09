import { Component, input } from '@angular/core';

@Component({
  selector: 'app-topbar',
  templateUrl: './topbar.html',
})
export class Topbar {
  readonly region = input('New Jersey');
  readonly environment = input('Local demo');
}
