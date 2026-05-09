import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { AlertBannerComponent } from '@app/shared/components/alert-banner/alert-banner.component';
import { ExploreService } from './services/explore.service';
import {
  EXPLORE_SECTOR_OPTIONS,
  EXPLORE_STAGE_OPTIONS,
  EXPLORE_GEO_OPTIONS,
  EXPLORE_CHECK_SIZE_OPTIONS,
  EXPLORE_LOOKING_FOR_OPTIONS
} from './explore.constants';

@Component({
  selector: 'ss-explore-intake',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, MatProgressSpinnerModule, AlertBannerComponent],
  templateUrl: './explore-intake.component.html',
  styleUrl: './explore-intake.component.scss'
})
export class ExploreIntakeComponent {
  private readonly _router = inject(Router);
  private readonly _exploreService = inject(ExploreService);

  public readonly sectorOptions = EXPLORE_SECTOR_OPTIONS;
  public readonly stageOptions = EXPLORE_STAGE_OPTIONS;
  public readonly geoOptions = EXPLORE_GEO_OPTIONS;
  public readonly checkSizeOptions = EXPLORE_CHECK_SIZE_OPTIONS;
  public readonly lookingForOptions = EXPLORE_LOOKING_FOR_OPTIONS;

  public selectedSectors: string[] = [];
  public selectedStages: string[] = [];
  public selectedGeo: string[] = [];
  public selectedCheckSize = '';
  public selectedLookingFor: string[] = [];

  public activePicker: 'sectors' | 'stages' | 'geo' | 'checkSize' | 'lookingFor' | null = null;
  public isSubmitting = false;
  public submitError = '';

  public get isComplete(): boolean {
    return (
      this.selectedSectors.length > 0 &&
      this.selectedStages.length > 0 &&
      this.selectedGeo.length > 0 &&
      !!this.selectedCheckSize
    );
  }

  public get completionCount(): number {
    let count = 0;
    if (this.selectedSectors.length > 0) { count++; }
    if (this.selectedStages.length > 0) { count++; }
    if (this.selectedGeo.length > 0) { count++; }
    if (this.selectedCheckSize) { count++; }
    if (this.selectedLookingFor.length > 0) { count++; }

    return count;
  }

  public checkSizeLabel(value: string): string {
    return this.checkSizeOptions.find((option) => option.value === value)?.label ?? value;
  }

  public togglePicker(token: 'sectors' | 'stages' | 'geo' | 'checkSize' | 'lookingFor'): void {
    this.activePicker = this.activePicker === token ? null : token;
  }

  public openPicker(token: 'sectors' | 'stages' | 'geo' | 'checkSize' | 'lookingFor'): void {
    this.activePicker = token;
  }

  public closePicker(): void {
    this.activePicker = null;
  }

  public toggleSector(sector: string): void {
    if (this.selectedSectors.includes(sector)) {
      this.selectedSectors = this.selectedSectors.filter((item) => item !== sector);
    } else {
      this.selectedSectors = [...this.selectedSectors, sector];
    }
  }

  public removeSector(sector: string): void {
    this.selectedSectors = this.selectedSectors.filter((item) => item !== sector);
  }

  public toggleStage(stage: string): void {
    if (this.selectedStages.includes(stage)) {
      this.selectedStages = this.selectedStages.filter((item) => item !== stage);
    } else {
      this.selectedStages = [...this.selectedStages, stage];
    }
  }

  public removeStage(stage: string): void {
    this.selectedStages = this.selectedStages.filter((item) => item !== stage);
  }

  public toggleGeo(geo: string): void {
    if (geo === 'All Utah') {
      this.selectedGeo = ['All Utah'];

      return;
    }

    const withoutAll = this.selectedGeo.filter((item) => item !== 'All Utah');

    if (withoutAll.includes(geo)) {
      this.selectedGeo = withoutAll.filter((item) => item !== geo);
    } else {
      this.selectedGeo = [...withoutAll, geo];
    }
  }

  public removeGeo(geo: string): void {
    this.selectedGeo = this.selectedGeo.filter((item) => item !== geo);
  }

  public selectCheckSize(value: string): void {
    this.selectedCheckSize = value;
    this.closePicker();
  }

  public toggleLookingFor(value: string): void {
    if (this.selectedLookingFor.includes(value)) {
      this.selectedLookingFor = this.selectedLookingFor.filter((item) => item !== value);
    } else {
      this.selectedLookingFor = [...this.selectedLookingFor, value];
    }
  }

  public async onSubmit(): Promise<void> {
    if (!this.isComplete || this.isSubmitting) {
      return;
    }

    this.isSubmitting = true;
    this.submitError = '';

    try {
      const uid = await this._exploreService.saveInvestorProfile({
        sectors: this.selectedSectors,
        stages: this.selectedStages,
        geoCounties: this.selectedGeo,
        checkSize: this.selectedCheckSize,
        lookingFor: this.selectedLookingFor
      });

      const response = await this._exploreService.recommendCompanies(uid);
      await this._router.navigate(['/b', response.sessionId]);
    } catch {
      this.submitError = 'Something went wrong. Please try again.';
    } finally {
      this.isSubmitting = false;
    }
  }
}
