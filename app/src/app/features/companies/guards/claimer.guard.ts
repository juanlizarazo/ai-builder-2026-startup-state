import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from '@angular/fire/auth';
import { Firestore, doc, getDoc } from '@angular/fire/firestore';

const HACKATHON_ROLE_KEY = 'hackathon_role';

export const claimerGuard: CanActivateFn = async (route) => {
  const auth = inject(Auth);
  const firestore = inject(Firestore);
  const router = inject(Router);

  await auth.authStateReady();

  if (!auth.currentUser || auth.currentUser.isAnonymous) {
    return router.createUrlTree(['/auth/login']);
  }

  if (localStorage.getItem(HACKATHON_ROLE_KEY) === 'admin') {
    return true;
  }

  const tokenResult = await auth.currentUser.getIdTokenResult();

  if (tokenResult.claims['admin'] === true) {
    return true;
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
