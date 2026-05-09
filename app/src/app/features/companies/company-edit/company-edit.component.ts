import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormArray, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { DecimalPipe } from '@angular/common';
import { Subscription } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';

import { AlertBannerComponent } from '@app/shared/components/alert-banner/alert-banner.component';
import { ScreenToolbarComponent } from '@app/shared/components/screen-toolbar/screen-toolbar.component';
import { CompanyService, ICompanyRecord } from '../services/company.service';
import { ClaimService } from '../services/claim.service';

interface IUploadingPhoto {
  file: File;
  previewUrl: string;
  progress: number;
  error?: string;
  uploadSub?: Subscription;
}

@Component({
  selector: 'ss-company-edit',
  standalone: true,
  imports: [
    DecimalPipe,
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSlideToggleModule,
    AlertBannerComponent,
    ScreenToolbarComponent
  ],
  templateUrl: './company-edit.component.html',
  styleUrl: './company-edit.component.scss'
})
export class CompanyEditComponent implements OnInit {
  private readonly _route = inject(ActivatedRoute);
  private readonly _router = inject(Router);
  private readonly _fb = inject(FormBuilder);
  private readonly _companyService = inject(CompanyService);
  private readonly _claimService = inject(ClaimService);

  public company: ICompanyRecord | null = null;
  public isLoading = true;
  public isSubmitting = false;
  public saveError = '';
  public saveSuccess = false;

  public uploadingPhotos: IUploadingPhoto[] = [];
  public existingPhotoUrls: string[] = [];

  public readonly form = this._fb.group({
    description: [''],
    isHiring: [false],
    employeeCount: [''],
    sector: [''],
    jobPostings: this._fb.array<FormGroup>([])
  });

  public get jobPostingsArray(): FormArray {
    return this.form.get('jobPostings') as FormArray;
  }

  public ngOnInit(): void {
    const companyId = this._route.snapshot.paramMap.get('id');

    if (!companyId) {
      this._router.navigate(['/directory']);

      return;
    }

    this._loadCompany(companyId);
  }

  public addJobPosting(): void {
    this.jobPostingsArray.push(
      this._fb.group({
        title: ['', Validators.required],
        link: ['']
      })
    );
  }

  public removeJobPosting(index: number): void {
    this.jobPostingsArray.removeAt(index);
  }

  public onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;

    if (!input.files) {
      return;
    }

    const companyId = this.company!.id;

    Array.from(input.files).forEach((file) => {
      const previewUrl = URL.createObjectURL(file);
      const uploadingPhoto: IUploadingPhoto = { file, previewUrl, progress: 0 };

      this.uploadingPhotos.push(uploadingPhoto);

      const sub = this._claimService.uploadPhoto(companyId, file).subscribe({
        next: (progressData) => {
          uploadingPhoto.progress = progressData.progress;

          if (progressData.downloadUrl) {
            this.existingPhotoUrls.push(progressData.downloadUrl);
            const index = this.uploadingPhotos.indexOf(uploadingPhoto);

            if (index !== -1) {
              this.uploadingPhotos.splice(index, 1);
            }

            URL.revokeObjectURL(previewUrl);
          }
        },
        error: () => {
          uploadingPhoto.error = 'Upload failed. Please try again.';
          uploadingPhoto.progress = 0;
        }
      });

      uploadingPhoto.uploadSub = sub;
    });

    input.value = '';
  }

  public async deletePhoto(url: string): Promise<void> {
    try {
      await this._claimService.deletePhoto(url);
      this.existingPhotoUrls = this.existingPhotoUrls.filter((existing) => existing !== url);
    } catch {
      this.saveError = 'Failed to delete photo. Please try again.';
    }
  }

  public async onSubmit(): Promise<void> {
    if (this.form.invalid || this.isSubmitting) {
      return;
    }

    this.isSubmitting = true;
    this.saveError = '';
    this.saveSuccess = false;

    try {
      const jobPostings = this.jobPostingsArray.value as Array<{ title: string; link: string }>;

      await this._claimService.updateCompanyProfile({
        companyId: this.company!.id,
        description: this.form.value.description ?? undefined,
        isHiring: this.form.value.isHiring ?? undefined,
        jobPostings: jobPostings.map((posting) => ({
          title: posting.title,
          link: posting.link || undefined
        })),
        employeeCount: this.form.value.employeeCount ?? undefined,
        sector: this.form.value.sector ?? undefined
      });

      this.saveSuccess = true;
    } catch {
      this.saveError = 'Failed to save changes. Please try again.';
    } finally {
      this.isSubmitting = false;
    }
  }

  public goBack(): void {
    this._router.navigate(['/companies', this.company!.id]);
  }

  private async _loadCompany(companyId: string): Promise<void> {
    try {
      this.company = await this._companyService.getCompany(companyId);
      this.existingPhotoUrls = [...(this.company.photoUrls ?? [])];

      this.form.patchValue({
        description: this.company.description ?? '',
        isHiring: this.company.isHiring,
        employeeCount: this.company.employeeCount ?? '',
        sector: this.company.sector ?? ''
      });

      (this.company.jobPostings ?? []).forEach((posting) => {
        this.jobPostingsArray.push(
          this._fb.group({
            title: [posting.title, Validators.required],
            link: [posting.link ?? '']
          })
        );
      });
    } catch {
      this.saveError = 'Failed to load company. Please try again.';
    } finally {
      this.isLoading = false;
    }
  }
}
