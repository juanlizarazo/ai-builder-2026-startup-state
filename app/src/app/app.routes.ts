import { Routes } from '@angular/router';
import { homeRoutes } from './home/home.routes';
import { authRoutes } from './auth/auth.routes';

export const routes: Routes = [
  ...homeRoutes,
  ...authRoutes,
  {
    path: '**',
    redirectTo: ''
  }
];
