import { Routes } from '@angular/router';
import { Layout } from '@app/core';
import { authGuard } from '@app/core/guards/auth.guard';

export const accountRoutes: Routes = [
  {
    path: 'account',
    data: { layout: Layout.Public },
    canActivate: [authGuard],
    children: [
      {
        path: 'briefings',
        loadComponent: () => import('./briefings/briefings.component').then((m) => m.BriefingsComponent)
      },
      {
        path: '',
        redirectTo: 'briefings',
        pathMatch: 'full'
      }
    ]
  }
];
