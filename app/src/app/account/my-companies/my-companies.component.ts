import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Auth } from '@angular/fire/auth';
import { Firestore, collection, getDocs, query, where } from '@angular/fire/firestore';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { LoadingService } from '@app/core/services/loading.service';
import { CompanyService, ICompanyRecord } from '@app/features/companies/services/company.service';

interface IClaimedCompanyCard {
  company: ICompanyRecord;
  claimStatus: StartupState.Firestore.Claim.ClaimStatus;
}

@Component({
  selector: 'ss-my-companies',
  standalone: true,
  imports: [RouterLink, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './my-companies.component.html',
  styleUrl: './my-companies.component.scss'
})
export class MyCompaniesComponent implements OnInit, OnDestroy {
  public claimedCompanies: IClaimedCompanyCard[] = [];
  public isLoading = true;
  public errorMessage = '';

  private readonly _auth = inject(Auth);
  private readonly _firestore = inject(Firestore);
  private readonly _loadingService = inject(LoadingService);
  private readonly _companyService = inject(CompanyService);

  public ngOnInit(): void {
    this._loadingService.show();
    this._loadCompanies();
  }

  public ngOnDestroy(): void {
    this._loadingService.hide();
  }

  private async _loadCompanies(): Promise<void> {
    const uid = this._auth.currentUser?.uid;

    if (!uid) {
      this.isLoading = false;
      this._loadingService.hide();

      return;
    }

    try {
      const claimsRef = collection(this._firestore, 'claims');
      const claimsQuery = query(claimsRef, where('uid', '==', uid));
      const snap = await getDocs(claimsQuery);

      const claims = snap.docs.map((docSnapshot) => ({
        ...docSnapshot.data() as StartupState.Firestore.Claim.IClaim,
        id: docSnapshot.id
      }));

      const activeStatuses: StartupState.Firestore.Claim.ClaimStatus[] = ['approved', 'pending', 'pending_review'];
      const activeClaims = claims.filter((claim) => activeStatuses.includes(claim.status));

      const companyResults = await Promise.allSettled(
        activeClaims.map((claim) => this._companyService.getCompany(claim.companyId))
      );

      this.claimedCompanies = companyResults
        .map((result, index) => ({ result, claim: activeClaims[index] }))
        .filter(({ result }) => result.status === 'fulfilled')
        .map(({ result, claim }) => ({
          company: (result as PromiseFulfilledResult<ICompanyRecord>).value,
          claimStatus: claim.status
        }));
    } catch {
      this.errorMessage = 'Could not load your companies. Please try again.';
    } finally {
      this.isLoading = false;
      this._loadingService.hide();
    }
  }

  public getStatusLabel(status: StartupState.Firestore.Claim.ClaimStatus): string {
    const labels: Record<StartupState.Firestore.Claim.ClaimStatus, string> = {
      approved: 'Claimed',
      pending: 'Pending verification',
      pending_review: 'Under review',
      rejected: 'Rejected'
    };

    return labels[status];
  }
}
