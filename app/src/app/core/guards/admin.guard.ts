import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from '@angular/fire/auth';

export const adminGuard: CanActivateFn = async () => {
  const auth = inject(Auth);
  const router = inject(Router);

  await auth.authStateReady();

  if (!auth.currentUser) {
    return router.createUrlTree(['/admin/unauthorized']);
  }

  const tokenResult = await auth.currentUser.getIdTokenResult();

  if (tokenResult.claims['admin'] === true) {
    return true;
  }

  return router.createUrlTree(['/admin/unauthorized']);
};
