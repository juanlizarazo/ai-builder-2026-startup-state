import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { AlertBannerComponent } from '@app/shared/components/alert-banner/alert-banner.component';
import { CompanyService, ICompanyRecord } from '../services/company.service';
import { MAPBOX_ACCESS_TOKEN } from '../company.constants';

@Component({
  selector: 'ss-company-detail',
  standalone: true,
  imports: [
    MatButtonModule,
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
  private readonly _companyService = inject(CompanyService);

  public company: ICompanyRecord | null = null;
  public isLoading = true;
  public errorMessage = '';

  public ngOnInit(): void {
    const id = this._route.snapshot.paramMap.get('id');

    if (!id) {
      this._router.navigate(['/directory']);

      return;
    }

    this._loadCompany(id);
  }

  public goBack(): void {
    this._router.navigate(['/directory']);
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
