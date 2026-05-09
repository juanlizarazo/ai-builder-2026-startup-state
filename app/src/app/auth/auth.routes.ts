import { Routes } from '@angular/router';
import { Layout } from '@app/core';
import { publicOnlyGuard } from '@app/core/guards/public-only.guard';

export const authRoutes: Routes = [
  {
    path: 'auth',
    data: { layout: Layout.Public },
    canActivate: [publicOnlyGuard],
    children: [
      {
        path: 'login',
        loadComponent: () => import('./login/login.component').then((m) => m.LoginComponent)
      },
      {
        path: '',
        redirectTo: 'login',
        pathMatch: 'full'
      }
    ]
  }
];
