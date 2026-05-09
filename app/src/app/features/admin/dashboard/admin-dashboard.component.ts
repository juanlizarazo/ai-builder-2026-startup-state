import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Subscription, combineLatest, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { AlertBannerComponent } from '@app/shared/components/alert-banner/alert-banner.component';
import { AdminService, IAdminClaim } from '../services/admin.service';

interface IResourceStats {
  total: number;
  published: number;
  draft: number;
}

@Component({
  selector: 'ss-admin-dashboard',
  standalone: true,
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    AlertBannerComponent
  ],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.scss'
})
export class AdminDashboardComponent implements OnInit, OnDestroy {
  private readonly _adminService = inject(AdminService);
  private readonly _router = inject(Router);
  private _sub?: Subscription;

  public isLoading = true;
  public resourcesError = '';
  public claimsError = '';
  public resourceStats: IResourceStats = { total: 0, published: 0, draft: 0 };
  public pendingClaims: IAdminClaim[] = [];
  public processingClaimId = '';
  public actionError = '';

  public ngOnInit(): void {
    this._sub = combineLatest([
      this._adminService.listResources().pipe(
        catchError(() => {
          this.resourcesError = 'Could not load resources.';

          return of([]);
        })
      ),
      this._adminService.listPendingClaims().pipe(
        catchError(() => {
          this.claimsError = 'Could not load claims. The index may still be building — refresh in a moment.';

          return of([]);
        })
      )
    ]).pipe(
      map(([resources, claims]) => ({ resources, claims }))
    ).subscribe({
      next: ({ resources, claims }) => {
        this.resourceStats = {
          total: resources.length,
          published: resources.filter((r) => r.status === 'published').length,
          draft: resources.filter((r) => r.status === 'draft').length
        };
        this.pendingClaims = claims;
        this.isLoading = false;
      }
    });
  }

  public ngOnDestroy(): void {
    this._sub?.unsubscribe();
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

  public goToCompany(companyId: string): void {
    this._router.navigate(['/companies', companyId]);
  }
}
