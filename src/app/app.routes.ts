import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'Operations overview | CREST',
    loadComponent: () =>
      import('./features/dashboard/dashboard-page').then((module) => module.DashboardPage),
  },
  {
    path: 'workspace/:entity/:recordId',
    title: 'Master data | CREST',
    loadComponent: () =>
      import('./features/master-data/master-data-page').then((module) => module.MasterDataPage),
  },
  {
    path: 'workspace/:entity',
    title: 'Master data | CREST',
    loadComponent: () =>
      import('./features/master-data/master-data-page').then((module) => module.MasterDataPage),
  },
  { path: '**', redirectTo: '' },
];
