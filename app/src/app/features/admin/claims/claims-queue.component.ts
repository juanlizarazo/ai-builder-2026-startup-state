import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { Subscription } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';

import { AlertBannerComponent } from '@app/shared/components/alert-banner/alert-banner.component';
import { AdminService, IAdminClaim } from '../services/admin.service';

@Component({
  selector: 'ss-claims-queue',
  standalone: true,
  imports: [
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTableModule,
    AlertBannerComponent
  ],
  templateUrl: './claims-queue.component.html',
  styleUrl: './claims-queue.component.scss'
})
export class ClaimsQueueComponent implements OnInit, OnDestroy {
  private readonly _adminService = inject(AdminService);
  private _claimsSub?: Subscription;

  public readonly displayedColumns = ['claimerName', 'claimerRole', 'claimerEmail', 'companyId', 'reason', 'actions'];

  public claims: IAdminClaim[] = [];
  public isLoading = true;
  public loadError = '';
  public actionError = '';
  public processingClaimId = '';

  public ngOnInit(): void {
    this._claimsSub = this._adminService.listPendingClaims().subscribe({
      next: (claims) => {
        this.claims = claims;
        this.isLoading = false;
      },
      error: () => {
        this.loadError = 'Failed to load claims. Please refresh.';
        this.isLoading = false;
      }
    });
  }

  public ngOnDestroy(): void {
    this._claimsSub?.unsubscribe();
  }

  public async approveClaim(claim: IAdminClaim): Promise<void> {
    if (this.processingClaimId) {
      return;
    }

    this.processingClaimId = claim.id;
    this.actionError = '';

    try {
      await this._adminService.approveClaim(claim.id);
    } catch {
      this.actionError = `Failed to approve claim for ${claim.claimerName}. Please try again.`;
    } finally {
      this.processingClaimId = '';
    }
  }

  public async rejectClaim(claim: IAdminClaim): Promise<void> {
    if (this.processingClaimId) {
      return;
    }

    this.processingClaimId = claim.id;
    this.actionError = '';

    try {
      await this._adminService.rejectClaim(claim.id);
    } catch {
      this.actionError = `Failed to reject claim for ${claim.claimerName}. Please try again.`;
    } finally {
      this.processingClaimId = '';
    }
  }
}
