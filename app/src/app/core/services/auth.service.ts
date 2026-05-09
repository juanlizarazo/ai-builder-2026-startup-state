import { Injectable, inject } from '@angular/core';
import {
  Auth,
  GoogleAuthProvider,
  User,
  authState,
  linkWithPopup,
  signInAnonymously,
  signInWithCredential,
  signInWithPopup,
  signOut
} from '@angular/fire/auth';
import { Firestore, doc, serverTimestamp, setDoc } from '@angular/fire/firestore';
import { Observable, map } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly _auth = inject(Auth);
  private readonly _firestore = inject(Firestore);

  public readonly user$: Observable<User | null> = authState(this._auth);
  public readonly isAnonymous$: Observable<boolean> = this.user$.pipe(
    map((user) => user?.isAnonymous ?? true)
  );
  public readonly isAuthenticated$: Observable<boolean> = this.user$.pipe(
    map((user) => !!user && !user.isAnonymous)
  );

  public async initializeAnonymousAuth(): Promise<void> {
    await this._auth.authStateReady();

    if (!this._auth.currentUser) {
      await signInAnonymously(this._auth);
    }
  }

  public async linkOrSignInWithGoogle(userKind: 'founder' | 'investor' = 'founder'): Promise<'linked' | 'signed-in'> {
    const provider = new GoogleAuthProvider();
    const currentUser = this._auth.currentUser;

    if (currentUser?.isAnonymous) {
      try {
        const linked = await linkWithPopup(currentUser, provider);
        await this._upsertUser(linked.user, userKind);

        return 'linked';
      } catch (error: unknown) {
        const firebaseError = error as { code?: string };

        if (firebaseError?.code !== 'auth/credential-already-in-use') {
          throw error;
        }

        const existingCredential = GoogleAuthProvider.credentialFromError(error as Parameters<typeof GoogleAuthProvider.credentialFromError>[0]);

        if (existingCredential) {
          const signedIn = await signInWithCredential(this._auth, existingCredential);
          await this._upsertUser(signedIn.user, userKind);

          return 'signed-in';
        }
      }
    }

    const credential = await signInWithPopup(this._auth, provider);
    await this._upsertUser(credential.user, userKind);

    return 'signed-in';
  }

  public async signOut(): Promise<void> {
    await signOut(this._auth);
  }

  public async refreshIdToken(): Promise<void> {
    await this._auth.currentUser?.getIdToken(true);
  }

  public async isAdmin(): Promise<boolean> {
    if (!this._auth.currentUser || this._auth.currentUser.isAnonymous) {
      return false;
    }

    const tokenResult = await this._auth.currentUser.getIdTokenResult();

    return tokenResult.claims['admin'] === true;
  }

  private async _upsertUser(user: User, kind: 'founder' | 'investor'): Promise<void> {
    const userRef = doc(this._firestore, 'users', user.uid);

    await setDoc(
      userRef,
      {
        uid: user.uid,
        email: user.email ?? '',
        displayName: user.displayName ?? '',
        photoURL: user.photoURL ?? null,
        kind,
        createdAt: serverTimestamp()
      },
      { merge: true }
    );
  }


}
