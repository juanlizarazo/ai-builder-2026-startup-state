import { Routes } from '@angular/router';
import { authRoutes } from './auth/auth.routes';
import { navigatorRoutes } from './features/navigator/navigator.routes';
import { companiesRoutes } from './features/companies/companies.routes';
import { adminRoutes } from './features/admin/admin.routes';
import { exploreRoutes } from './features/explore/explore.routes';
import { accountRoutes } from './account/account.routes';
import { Layout } from '@app/core';

export const routes: Routes = [
  {
    path: '',
    data: { layout: Layout.Public },
    loadComponent: () => import('./features/landing/landing.component').then((m) => m.LandingComponent)
  },
  ...navigatorRoutes,
  ...companiesRoutes,
  ...adminRoutes,
  ...authRoutes,
  ...exploreRoutes,
  ...accountRoutes,
  {
    path: 'map',
    data: { layout: Layout.Public },
    loadComponent: () => import('./features/map/map.component').then((m) => m.MapComponent)
  },
  {
    path: 'resources',
    data: { layout: Layout.Public },
    loadComponent: () => import('./features/resources/resources-browse.component').then((m) => m.ResourcesBrowseComponent)
  },
  {
    path: '**',
    redirectTo: ''
  }
];
