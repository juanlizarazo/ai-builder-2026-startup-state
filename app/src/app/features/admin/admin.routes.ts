import { Routes } from '@angular/router';
import { Layout } from '@app/core';
import { authGuard } from '@app/core/guards/auth.guard';
import { adminGuard } from '@app/core/guards/admin.guard';

export const adminRoutes: Routes = [
  {
    path: 'admin/unauthorized',
    data: { layout: Layout.Public },
    loadComponent: () => import('./unauthorized/unauthorized.component').then((m) => m.UnauthorizedComponent)
  },
  {
    path: 'admin',
    data: { layout: Layout.Main },
    canActivate: [authGuard, adminGuard],
    children: [
      {
        path: '',
        loadComponent: () => import('./dashboard/admin-dashboard.component').then((m) => m.AdminDashboardComponent)
      },
      {
        path: 'resources',
        loadComponent: () => import('./resources/resources-list/resources-list.component').then((m) => m.ResourcesListComponent)
      },
      {
        path: 'resources/new',
        loadComponent: () => import('./resources/resource-edit/resource-edit.component').then((m) => m.ResourceEditComponent)
      },
      {
        path: 'resources/:id',
        loadComponent: () => import('./resources/resource-edit/resource-edit.component').then((m) => m.ResourceEditComponent)
      },
      {
        path: 'claims',
        loadComponent: () => import('./claims/claims-queue.component').then((m) => m.ClaimsQueueComponent)
      }
    ]
  }
];
