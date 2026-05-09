import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';

import { ScreenToolbarComponent } from '@app/shared/components/screen-toolbar/screen-toolbar.component';
import { AlertBannerComponent } from '@app/shared/components/alert-banner/alert-banner.component';
import { CompanyService, ICompanyRecord } from '../services/company.service';

@Component({
  selector: 'ss-company-detail',
  standalone: true,
  imports: [
    RouterModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatDividerModule,
    ScreenToolbarComponent,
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
