import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from '@angular/fire/auth';
import { HACKATHON_ROLE_KEY } from '@app/auth/role-select/role-select.component';

export const adminGuard: CanActivateFn = async () => {
  const auth = inject(Auth);
  const router = inject(Router);

  await auth.authStateReady();

  if (!auth.currentUser) {
    return router.createUrlTree(['/admin/unauthorized']);
  }

  if (localStorage.getItem(HACKATHON_ROLE_KEY) === 'admin') {
    return true;
  }

  const tokenResult = await auth.currentUser.getIdTokenResult();

  if (tokenResult.claims['admin'] === true) {
    return true;
  }

  return router.createUrlTree(['/admin/unauthorized']);
};
