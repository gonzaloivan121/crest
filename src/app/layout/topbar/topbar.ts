import { Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../auth/auth.service';

@Component({
  host: { class: 'sticky top-0 z-30 block shrink-0' },
  selector: 'app-topbar',
  templateUrl: './topbar.html',
})
export class Topbar {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly region = input('New Jersey');
  readonly environment = input('Local demo data');

  protected logout(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/login');
  }
}
