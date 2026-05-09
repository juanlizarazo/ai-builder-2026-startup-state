import { Routes } from '@angular/router';
import { Layout } from '@app/core';
import { authGuard } from '@app/core/guards/auth.guard';
import { claimerGuard } from './guards/claimer.guard';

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
  },
  {
    path: 'companies/:id/edit',
    data: { layout: Layout.Main },
    canActivate: [authGuard, claimerGuard],
    loadComponent: () => import('./company-edit/company-edit.component').then((m) => m.CompanyEditComponent)
  },
  {
    path: 'claim/verify',
    data: { layout: Layout.Public },
    loadComponent: () => import('./claim-verify/claim-verify.component').then((m) => m.ClaimVerifyComponent)
  }
];
