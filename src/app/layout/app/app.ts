import { Component } from '@angular/core';
import { AppLayout } from '../app-layout/app-layout';

@Component({
  imports: [AppLayout],
  host: {
    class: 'block h-full overflow-hidden bg-[#f5f7f5] font-sans text-[#293a30] antialiased',
  },
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {}
