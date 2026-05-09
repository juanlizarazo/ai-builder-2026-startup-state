import { Routes } from '@angular/router';
import { Layout } from '@app/core';

export const exploreRoutes: Routes = [
  {
    path: 'explore',
    data: { layout: Layout.Public },
    loadComponent: () => import('./explore-intake.component').then((m) => m.ExploreIntakeComponent)
  }
];
