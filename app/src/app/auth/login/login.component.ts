import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { AlertBannerComponent } from '@app/shared/components/alert-banner/alert-banner.component';
import { AuthService } from '@app/core/services/auth.service';

@Component({
  selector: 'ss-login',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, AlertBannerComponent],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent implements OnInit {
  public isLoading = false;
  public error = '';
  public credentialCollision = false;
  public redirectTo = '/';

  private readonly _authService = inject(AuthService);
  private readonly _router = inject(Router);
  private readonly _route = inject(ActivatedRoute);

  public get contextCopy(): string {
    if (this._route.snapshot.queryParamMap.get('context') === 'save') {
      return 'Save this briefing — sign in to keep it';
    }

    return 'Sign in to see your saved blueprints';
  }

  public ngOnInit(): void {
    this.redirectTo = this._route.snapshot.queryParamMap.get('redirectTo') ?? '/';
  }

  public async signInWithGoogle(): Promise<void> {
    this.error = '';
    this.credentialCollision = false;
    this.isLoading = true;

    try {
      const result = await this._authService.linkOrSignInWithGoogle();

      if (result === 'signed-in') {
        this.credentialCollision = true;
        await this._router.navigate(['/account/briefings']);
      } else {
        await this._router.navigateByUrl(this.redirectTo);
      }
    } catch {
      this.error = 'Sign in failed. Please try again.';
    } finally {
      this.isLoading = false;
    }
  }
}
