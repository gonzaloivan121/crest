import { Routes } from '@angular/router';
import { authGuard } from './auth/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Employee sign in | CREST',
    loadComponent: () =>
      import('./features/login/login-page').then((module) => module.LoginPage),
  },
  {
    path: '',
    title: 'Operations overview | CREST',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/dashboard/dashboard-page').then((module) => module.DashboardPage),
  },
  {
    path: 'workspace/:entity/:recordId',
    title: 'Master data | CREST',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/master-data/master-data-page').then((module) => module.MasterDataPage),
  },
  {
    path: 'workspace/:entity',
    title: 'Master data | CREST',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/master-data/master-data-page').then((module) => module.MasterDataPage),
  },
  { path: '**', redirectTo: '' },
];
