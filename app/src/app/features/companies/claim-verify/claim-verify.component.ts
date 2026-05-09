import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { ClaimService } from '../services/claim.service';

type VerifyState = 'loading' | 'approved' | 'pending_review' | 'expired' | 'error';

@Component({
  selector: 'ss-claim-verify',
  standalone: true,
  imports: [RouterLink, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './claim-verify.component.html',
  styleUrl: './claim-verify.component.scss'
})
export class ClaimVerifyComponent implements OnInit {
  private readonly _route = inject(ActivatedRoute);
  private readonly _router = inject(Router);
  private readonly _claimService = inject(ClaimService);

  public verifyState: VerifyState = 'loading';
  public companyId = '';
  public errorMessage = '';

  public ngOnInit(): void {
    const token = this._route.snapshot.queryParamMap.get('token');

    if (!token) {
      this.verifyState = 'error';
      this.errorMessage = 'Invalid verification link. No token found.';

      return;
    }

    this._verify(token);
  }

  public goToEdit(): void {
    this._router.navigate(['/companies', this.companyId, 'edit']);
  }

  public goToProfile(): void {
    this._router.navigate(['/companies', this.companyId]);
  }

  private async _verify(token: string): Promise<void> {
    try {
      const result = await this._claimService.verifyClaim(token);
      this.companyId = result.companyId;
      this.verifyState = result.status;
    } catch (error: unknown) {
      const message = this._parseError(error);

      if (message === 'expired') {
        this.verifyState = 'expired';
      } else {
        this.verifyState = 'error';
        this.errorMessage = message;
      }
    }
  }

  private _parseError(error: unknown): string {
    if (typeof error === 'object' && error !== null && 'message' in error) {
      const message = (error as { message: string }).message;

      if (message.includes('deadline-exceeded') || message.includes('expired')) {
        return 'expired';
      }

      if (message.includes('not-found') || message.includes('Invalid')) {
        return 'This verification link is invalid or has already been used.';
      }

      if (message.includes('unauthenticated')) {
        return 'Sign in first, then click the verification link again.';
      }

      if (message.includes('permission-denied') && message.includes('different account')) {
        return 'This verification link was sent to a different account. Sign in with the account that made the claim.';
      }
    }

    return 'Verification failed. Please try claiming the company again.';
  }
}
