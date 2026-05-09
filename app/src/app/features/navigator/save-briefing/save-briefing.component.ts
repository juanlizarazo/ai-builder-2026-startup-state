import { Component, EventEmitter, Output, inject } from '@angular/core';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { AlertBannerComponent } from '@app/shared/components/alert-banner/alert-banner.component';
import { AuthService } from '@app/core/services/auth.service';

@Component({
  selector: 'ss-save-briefing',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, MatProgressSpinnerModule, AlertBannerComponent],
  templateUrl: './save-briefing.component.html',
  styleUrl: './save-briefing.component.scss'
})
export class SaveBriefingComponent {
  @Output() public readonly closed = new EventEmitter<void>();

  public isSubmitting = false;
  public saveError = '';

  private readonly _authService = inject(AuthService);
  private readonly _router = inject(Router);

  public async onSaveWithGoogle(): Promise<void> {
    if (this.isSubmitting) {
      return;
    }

    this.isSubmitting = true;
    this.saveError = '';

    try {
      const result = await this._authService.linkOrSignInWithGoogle();

      if (result === 'linked') {
        this.closed.emit();
      } else {
        this.saveError = 'This Google account already has saved blueprints. We\'ve signed you in — your previous anonymous blueprint won\'t carry over.';
        setTimeout(() => {
          this._router.navigate(['/account/briefings']);
        }, 2500);
      }
    } catch {
      this.saveError = 'Sign in failed. Please try again.';
    } finally {
      this.isSubmitting = false;
    }
  }

  public onCancel(): void {
    this.closed.emit();
  }
}
