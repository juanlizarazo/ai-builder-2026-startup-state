import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatCardModule } from '@angular/material/card';
import { FormsModule } from '@angular/forms';

import { ScreenToolbarComponent } from '@app/shared/components/screen-toolbar/screen-toolbar.component';
import { CompanyService, ICompanyRecord } from '../services/company.service';
import { COMPANY_SECTOR_OPTIONS, COMPANY_STAGE_OPTIONS } from '../company.constants';

@Component({
  selector: 'ss-directory',
  standalone: true,
  imports: [
    FormsModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatCardModule,
    ScreenToolbarComponent
  ],
  templateUrl: './directory.component.html',
  styleUrl: './directory.component.scss'
})
export class DirectoryComponent implements OnInit, OnDestroy {
  private readonly _router = inject(Router);
  private readonly _companyService = inject(CompanyService);

  public readonly sectorOptions = COMPANY_SECTOR_OPTIONS;
  public readonly stageOptions = COMPANY_STAGE_OPTIONS;

  public allCompanies: ICompanyRecord[] = [];
  public filteredCompanies: ICompanyRecord[] = [];
  public isLoading = true;
  public searchQuery = '';
  public selectedSectors = new Set<string>();
  public selectedStages = new Set<string>();

  private _companiesSub?: Subscription;

  public ngOnInit(): void {
    this._companiesSub = this._companyService.listCompanies().subscribe((companies) => {
      this.allCompanies = companies;
      this.isLoading = false;
      this._applyFilters();
    });
  }

  public ngOnDestroy(): void {
    this._companiesSub?.unsubscribe();
  }

  public onSearchChange(): void {
    this._applyFilters();
  }

  public toggleSector(sector: string): void {
    if (this.selectedSectors.has(sector)) {
      this.selectedSectors.delete(sector);
    } else {
      this.selectedSectors.add(sector);
    }

    this._applyFilters();
  }

  public toggleStage(stage: string): void {
    if (this.selectedStages.has(stage)) {
      this.selectedStages.delete(stage);
    } else {
      this.selectedStages.add(stage);
    }

    this._applyFilters();
  }

  public clearFilters(): void {
    this.searchQuery = '';
    this.selectedSectors.clear();
    this.selectedStages.clear();
    this._applyFilters();
  }

  public get hasActiveFilters(): boolean {
    return !!(this.searchQuery || this.selectedSectors.size || this.selectedStages.size);
  }

  public openCompany(company: ICompanyRecord): void {
    this._router.navigate(['/companies', company.id]);
  }

  public openMap(): void {
    this._router.navigate(['/map']);
  }

  private _applyFilters(): void {
    let results = this.allCompanies;

    if (this.searchQuery.trim()) {
      const query = this.searchQuery.trim().toLowerCase();
      results = results.filter((company) =>
        company.name.toLowerCase().includes(query) ||
        company.description?.toLowerCase().includes(query) ||
        company.sector?.toLowerCase().includes(query)
      );
    }

    if (this.selectedSectors.size > 0) {
      results = results.filter((company) =>
        company.sector && this.selectedSectors.has(company.sector.trim())
      );
    }

    if (this.selectedStages.size > 0) {
      results = results.filter((company) =>
        company.stage && this.selectedStages.has(company.stage.trim())
      );
    }

    this.filteredCompanies = results;
  }
}
