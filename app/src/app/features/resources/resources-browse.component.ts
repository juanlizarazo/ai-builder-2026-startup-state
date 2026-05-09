import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { ScreenToolbarComponent } from '@app/shared/components/screen-toolbar/screen-toolbar.component';
import { ResourceService, IResourceRecord } from './resource.service';
import { INTAKE_INDUSTRY_OPTIONS, INTAKE_STAGE_OPTIONS, INTAKE_NEEDS_OPTIONS } from '../navigator/navigator.constants';

@Component({
  selector: 'ss-resources-browse',
  standalone: true,
  imports: [
    FormsModule,
    RouterModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    ScreenToolbarComponent
  ],
  templateUrl: './resources-browse.component.html',
  styleUrl: './resources-browse.component.scss'
})
export class ResourcesBrowseComponent implements OnInit, OnDestroy {
  private readonly _router = inject(Router);
  private readonly _resourceService = inject(ResourceService);

  public readonly industryOptions = INTAKE_INDUSTRY_OPTIONS;
  public readonly stageOptions = INTAKE_STAGE_OPTIONS;
  public readonly needsOptions = INTAKE_NEEDS_OPTIONS;

  public allResources: IResourceRecord[] = [];
  public filteredResources: IResourceRecord[] = [];
  public isLoading = true;
  public searchQuery = '';
  public selectedIndustries = new Set<string>();
  public selectedStages = new Set<string>();
  public selectedNeeds = new Set<string>();

  private _resourcesSub?: Subscription;

  public ngOnInit(): void {
    this._resourcesSub = this._resourceService.listPublishedResources().subscribe((resources) => {
      this.allResources = resources;
      this.isLoading = false;
      this._applyFilters();
    });
  }

  public ngOnDestroy(): void {
    this._resourcesSub?.unsubscribe();
  }

  public onSearchChange(): void {
    this._applyFilters();
  }

  public toggleIndustry(industry: string): void {
    if (this.selectedIndustries.has(industry)) {
      this.selectedIndustries.delete(industry);
    } else {
      this.selectedIndustries.add(industry);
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

  public toggleNeed(need: string): void {
    if (this.selectedNeeds.has(need)) {
      this.selectedNeeds.delete(need);
    } else {
      this.selectedNeeds.add(need);
    }

    this._applyFilters();
  }

  public clearFilters(): void {
    this.searchQuery = '';
    this.selectedIndustries.clear();
    this.selectedStages.clear();
    this.selectedNeeds.clear();
    this._applyFilters();
  }

  public get hasActiveFilters(): boolean {
    return !!(
      this.searchQuery ||
      this.selectedIndustries.size ||
      this.selectedStages.size ||
      this.selectedNeeds.size
    );
  }

  public get filteredCount(): number {
    return this.filteredResources.length;
  }

  public get totalCount(): number {
    return this.allResources.length;
  }

  public startBriefing(): void {
    this._router.navigate(['/intake']);
  }

  private _applyFilters(): void {
    let results = this.allResources;

    if (this.searchQuery.trim()) {
      const queryStr = this.searchQuery.trim().toLowerCase();
      results = results.filter((resource) =>
        resource.title.toLowerCase().includes(queryStr) ||
        resource.description.toLowerCase().includes(queryStr)
      );
    }

    if (this.selectedIndustries.size > 0) {
      results = results.filter((resource) =>
        resource.industries.some((industry) => this.selectedIndustries.has(industry))
      );
    }

    if (this.selectedStages.size > 0) {
      results = results.filter((resource) =>
        this.selectedStages.has(resource.stage) || resource.stage === 'All Stages'
      );
    }

    if (this.selectedNeeds.size > 0) {
      results = results.filter((resource) =>
        resource.needs.some((need) => this.selectedNeeds.has(need))
      );
    }

    this.filteredResources = results;
  }
}
