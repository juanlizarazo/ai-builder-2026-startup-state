import { Routes } from '@angular/router';
import { Layout } from '@app/core';

export const authRoutes: Routes = [
  {
    path: 'auth',
    data: { layout: Layout.Public },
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
