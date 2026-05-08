import { Routes } from '@angular/router';
import { Layout } from '@app/core';

export const navigatorRoutes: Routes = [
  {
    path: 'intake',
    data: { layout: Layout.Public },
    loadComponent: () => import('./intake/intake.component').then((m) => m.IntakeComponent)
  },
  {
    path: 'b/:id',
    data: { layout: Layout.Public },
    loadComponent: () => import('./briefing/briefing.component').then((m) => m.BriefingComponent)
  }
];
