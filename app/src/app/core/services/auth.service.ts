import { Injectable, inject } from '@angular/core';
import { Auth, signInAnonymously } from '@angular/fire/auth';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly _auth = inject(Auth);

  public async initializeAnonymousAuth(): Promise<void> {
    await this._auth.authStateReady();

    if (!this._auth.currentUser) {
      await signInAnonymously(this._auth);
    }
  }
}
