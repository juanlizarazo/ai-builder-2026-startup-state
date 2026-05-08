import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Auth, GoogleAuthProvider, signInWithPopup } from '@angular/fire/auth';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { AlertBannerComponent } from '@app/shared/components/alert-banner/alert-banner.component';

@Component({
  selector: 'ss-login',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, AlertBannerComponent],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent {
  public isLoading = false;
  public error = '';

  private readonly _auth = inject(Auth);
  private readonly _router = inject(Router);

  public async signInWithGoogle(): Promise<void> {
    this.error = '';
    this.isLoading = true;

    try {
      await signInWithPopup(this._auth, new GoogleAuthProvider());
      await this._router.navigate(['/']);
    } catch {
      this.error = 'Sign in failed. Please try again.';
    } finally {
      this.isLoading = false;
    }
  }
}
