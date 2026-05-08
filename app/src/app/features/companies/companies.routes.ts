import { Routes } from '@angular/router';
import { Layout } from '@app/core';

export const companiesRoutes: Routes = [
  {
    path: 'directory',
    data: { layout: Layout.Public },
    loadComponent: () => import('./directory/directory.component').then((m) => m.DirectoryComponent)
  },
  {
    path: 'companies/:id',
    data: { layout: Layout.Public },
    loadComponent: () => import('./company-detail/company-detail.component').then((m) => m.CompanyDetailComponent)
  }
];
