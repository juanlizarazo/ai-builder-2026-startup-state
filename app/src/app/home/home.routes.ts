import { Routes } from '@angular/router';
import { Layout } from '@app/core';

export const homeRoutes: Routes = [
  {
    path: '',
    data: { layout: Layout.Main },
    loadComponent: () => import('./home.component').then((m) => m.HomeComponent)
  }
];
