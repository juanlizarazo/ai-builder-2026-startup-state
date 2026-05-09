import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Location } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Auth } from '@angular/fire/auth';

import { AlertBannerComponent } from '@app/shared/components/alert-banner/alert-banner.component';
import { CompanyService, ICompanyRecord } from '../services/company.service';
import { ClaimDialogComponent } from '../claim-dialog/claim-dialog.component';
import { MAPBOX_ACCESS_TOKEN } from '../company.constants';

@Component({
  selector: 'ss-company-detail',
  standalone: true,
  imports: [
    MatButtonModule,
    MatDialogModule,
    MatIconModule,
    MatProgressSpinnerModule,
    AlertBannerComponent
  ],
  templateUrl: './company-detail.component.html',
  styleUrl: './company-detail.component.scss'
})
export class CompanyDetailComponent implements OnInit {
  private readonly _route = inject(ActivatedRoute);
  private readonly _router = inject(Router);
  private readonly _location = inject(Location);
  private readonly _companyService = inject(CompanyService);
  private readonly _auth = inject(Auth);
  private readonly _dialog = inject(MatDialog);

  public company: ICompanyRecord | null = null;
  public isLoading = true;
  public errorMessage = '';

  public get currentUserId(): string | null {
    return this._auth.currentUser?.uid ?? null;
  }

  public get isOwner(): boolean {
    return !!this.company?.claimedBy && this.company.claimedBy === this.currentUserId;
  }

  public get canClaim(): boolean {
    if (localStorage.getItem('hackathon_role') === 'admin') {
      return false;
    }

    return !this.company?.claimedBy && !!this._auth.currentUser && !this._auth.currentUser.isAnonymous;
  }

  public ngOnInit(): void {
    const id = this._route.snapshot.paramMap.get('id');

    if (!id) {
      this._router.navigate(['/directory']);

      return;
    }

    this._loadCompany(id);
  }

  public goBack(): void {
    this._location.back();
  }

  public openClaimDialog(): void {
    this._dialog.open(ClaimDialogComponent, {
      data: { companyId: this.company!.id, companyName: this.company!.name },
      width: '460px'
    });
  }

  public goToEdit(): void {
    this._router.navigate(['/companies', this.company!.id, 'edit']);
  }

  public getStaticMapUrl(company: ICompanyRecord): string {
    const markerColor = company.isHiring ? '4ade80' : 'F5B041';

    if (company.lat && company.lng) {
      const lng = company.lng.toFixed(6);
      const lat = company.lat.toFixed(6);

      return `https://api.mapbox.com/styles/v1/mapbox/satellite-streets-v12/static/pin-l+${markerColor}(${lng},${lat})/${lng},${lat},14,0/800x400@2x?access_token=${MAPBOX_ACCESS_TOKEN}`;
    }

    return `https://api.mapbox.com/styles/v1/mapbox/satellite-streets-v12/static/-111.891,40.760,7,0/800x400@2x?access_token=${MAPBOX_ACCESS_TOKEN}`;
  }

  private async _loadCompany(id: string): Promise<void> {
    try {
      this.company = await this._companyService.getCompany(id);
    } catch {
      this.errorMessage = 'Company not found. It may have been removed.';
    } finally {
      this.isLoading = false;
    }
  }
}
