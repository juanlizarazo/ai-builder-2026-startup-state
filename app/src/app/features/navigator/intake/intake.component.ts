import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { AlertBannerComponent } from '@app/shared/components/alert-banner/alert-banner.component';
import { NavigatorService } from '../services/navigator.service';
import {
  INTAKE_STAGE_OPTIONS,
  INTAKE_INDUSTRY_OPTIONS,
  INTAKE_COUNTY_OPTIONS,
  INTAKE_NEEDS_OPTIONS,
  INTAKE_URGENCY_OPTIONS
} from '../navigator.constants';

@Component({
  selector: 'ss-intake',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, MatProgressSpinnerModule, AlertBannerComponent],
  templateUrl: './intake.component.html',
  styleUrl: './intake.component.scss'
})
export class IntakeComponent {
  private readonly _router = inject(Router);
  private readonly _navigatorService = inject(NavigatorService);

  public readonly stageOptions = INTAKE_STAGE_OPTIONS;
  public readonly industryOptions = INTAKE_INDUSTRY_OPTIONS;
  public readonly countyOptions = INTAKE_COUNTY_OPTIONS;
  public readonly needsOptions = INTAKE_NEEDS_OPTIONS;
  public readonly urgencyOptions = INTAKE_URGENCY_OPTIONS;

  public selectedStage = '';
  public selectedIndustries: string[] = [];
  public selectedCounty = '';
  public selectedNeeds: string[] = [];
  public selectedUrgency = '';

  public activePicker: 'stage' | 'industries' | 'county' | 'needs' | 'urgency' | null = null;
  public isSubmitting = false;
  public submitError = '';

  public get isComplete(): boolean {
    return (
      !!this.selectedStage &&
      this.selectedIndustries.length > 0 &&
      !!this.selectedCounty &&
      this.selectedNeeds.length > 0 &&
      !!this.selectedUrgency
    );
  }

  public get completionCount(): number {
    let count = 0;
    if (this.selectedStage) { count++; }
    if (this.selectedIndustries.length > 0) { count++; }
    if (this.selectedCounty) { count++; }
    if (this.selectedNeeds.length > 0) { count++; }
    if (this.selectedUrgency) { count++; }

    return count;
  }

  public urgencyLabel(urgency: string): string {
    return this.urgencyOptions.find((o) => o.value === urgency)?.label ?? urgency;
  }

  public togglePicker(token: 'stage' | 'industries' | 'county' | 'needs' | 'urgency'): void {
    this.activePicker = this.activePicker === token ? null : token;
  }

  public openPicker(token: 'stage' | 'industries' | 'county' | 'needs' | 'urgency'): void {
    this.activePicker = token;
  }

  public closePicker(): void {
    this.activePicker = null;
  }

  public selectStage(stage: string): void {
    this.selectedStage = stage;
    this.closePicker();
  }

  public toggleIndustry(industry: string): void {
    if (this.selectedIndustries.includes(industry)) {
      this.selectedIndustries = this.selectedIndustries.filter((i) => i !== industry);
    } else {
      this.selectedIndustries = [...this.selectedIndustries, industry];
    }
  }

  public removeIndustry(industry: string): void {
    this.selectedIndustries = this.selectedIndustries.filter((i) => i !== industry);
  }

  public selectCounty(county: string): void {
    this.selectedCounty = county;
    this.closePicker();
  }

  public toggleNeed(need: string): void {
    if (this.selectedNeeds.includes(need)) {
      this.selectedNeeds = this.selectedNeeds.filter((n) => n !== need);
    } else {
      this.selectedNeeds = [...this.selectedNeeds, need];
    }
  }

  public removeNeed(need: string): void {
    this.selectedNeeds = this.selectedNeeds.filter((n) => n !== need);
  }

  public selectUrgency(urgency: string): void {
    this.selectedUrgency = urgency;
    this.closePicker();
  }

  public async onSubmit(): Promise<void> {
    if (!this.isComplete || this.isSubmitting) {
      return;
    }

    this.isSubmitting = true;
    this.submitError = '';

    try {
      await this._navigatorService.saveProfile({
        stage: this.selectedStage,
        industries: this.selectedIndustries,
        county: this.selectedCounty,
        needs: this.selectedNeeds,
        urgency: this.selectedUrgency
      });

      await this._router.navigate(['/b', 'new']);
    } catch {
      this.submitError = 'Something went wrong. Please try again.';
    } finally {
      this.isSubmitting = false;
    }
  }
}
