import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from '@angular/fire/auth';
import { Firestore, doc, getDoc } from '@angular/fire/firestore';

export const claimerGuard: CanActivateFn = async (route) => {
  const auth = inject(Auth);
  const firestore = inject(Firestore);
  const router = inject(Router);

  await auth.authStateReady();

  if (!auth.currentUser || auth.currentUser.isAnonymous) {
    return router.createUrlTree(['/auth/login']);
  }

  const companyId = route.paramMap.get('id');

  if (!companyId) {
    return router.createUrlTree(['/directory']);
  }

  const companySnap = await getDoc(doc(firestore, 'companies', companyId));

  if (!companySnap.exists()) {
    return router.createUrlTree(['/directory']);
  }

  const company = companySnap.data();

  if (company['claimedBy'] !== auth.currentUser.uid) {
    return router.createUrlTree(['/companies', companyId]);
  }

  return true;
};
