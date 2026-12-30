import { ResolveFn, Routes } from '@angular/router';
import { authGuard, alreadyAuthenticatedGuard } from './auth/auth.guard';
import { entityDefinitions, isEntityKind } from './domain/master-data';

const workspaceTitle: ResolveFn<string> = (route) => {
  const entity = route.paramMap.get('entity');
  return `${isEntityKind(entity) ? entityDefinitions[entity].label : 'Master data'} | CREST`;
};

export const routes: Routes = [
  {
    path: 'login',
    title: 'Employee sign in | CREST',
    canActivate: [alreadyAuthenticatedGuard],
    loadComponent: () => import('./features/login/login-page').then((module) => module.LoginPage),
  },
  {
    path: '',
    title: 'Overview | CREST',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/dashboard/dashboard-page').then((module) => module.DashboardPage),
  },
  {
    path: 'map',
    title: 'Location Map | CREST',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/location-map/location-map-page').then((module) => module.LocationMapPage),
  },
  {
    path: 'settings',
    title: 'Settings | CREST',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/settings/settings-page').then((module) => module.SettingsPage),
  },
  {
    path: 'help',
    title: 'Help | CREST',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/help/help-page').then((module) => module.HelpPage),
  },
  {
    path: 'workspace/:entity/:recordId',
    title: workspaceTitle,
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/master-data/master-data-page').then((module) => module.MasterDataPage),
  },
  {
    path: 'workspace/:entity',
    title: workspaceTitle,
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/master-data/master-data-page').then((module) => module.MasterDataPage),
  },
  { path: '**', redirectTo: '' },
];
