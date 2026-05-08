import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';

import { AlertBannerComponent } from '@app/shared/components/alert-banner/alert-banner.component';
import { ScreenToolbarComponent } from '@app/shared/components/screen-toolbar/screen-toolbar.component';
import { AdminService, IResourceFormData } from '../../services/admin.service';
import { ConfirmDeleteDialogComponent } from './confirm-delete-dialog.component';
import {
  INTAKE_INDUSTRY_OPTIONS,
  INTAKE_COUNTY_OPTIONS,
  INTAKE_NEEDS_OPTIONS
} from '../../../navigator/navigator.constants';

const STAGE_OPTIONS = ['Pre-Revenue', 'Early Stage Growth', 'Late Stage Growth', 'All Stages'];

@Component({
  selector: 'ss-resource-edit',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCheckboxModule,
    MatDialogModule,
    MatDividerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatSlideToggleModule,
    AlertBannerComponent,
    ScreenToolbarComponent
  ],
  templateUrl: './resource-edit.component.html',
  styleUrl: './resource-edit.component.scss'
})
export class ResourceEditComponent implements OnInit {
  private readonly _route = inject(ActivatedRoute);
  private readonly _router = inject(Router);
  private readonly _fb = inject(FormBuilder);
  private readonly _adminService = inject(AdminService);
  private readonly _dialog = inject(MatDialog);

  public readonly industryOptions = INTAKE_INDUSTRY_OPTIONS;
  public readonly countyOptions = INTAKE_COUNTY_OPTIONS;
  public readonly needsOptions = INTAKE_NEEDS_OPTIONS;
  public readonly stageOptions = STAGE_OPTIONS;

  public isNew = false;
  public isLoading = true;
  public isSubmitting = false;
  public isDeleting = false;
  public saveError = '';
  public resourceId = '';

  public readonly form = this._fb.group({
    title: ['', Validators.required],
    description: ['', Validators.required],
    link: [''],
    email: [''],
    stage: ['All Stages', Validators.required],
    status: ['draft' as 'draft' | 'published'],
    industries: [[] as string[]],
    locations: [[] as string[]],
    communities: [[] as string[]],
    needs: [[] as string[]]
  });

  public ngOnInit(): void {
    const id = this._route.snapshot.paramMap.get('id');
    this.isNew = id === 'new';

    if (this.isNew) {
      this.isLoading = false;

      return;
    }

    this.resourceId = id ?? '';
    this._loadResource(this.resourceId);
  }

  public isIndustrySelected(industry: string): boolean {
    return (this.form.value.industries ?? []).includes(industry);
  }

  public toggleIndustry(industry: string): void {
    const current = this.form.value.industries ?? [];

    if (current.includes(industry)) {
      this.form.patchValue({ industries: current.filter((item) => item !== industry) });
    } else {
      this.form.patchValue({ industries: [...current, industry] });
    }
  }

  public isLocationSelected(location: string): boolean {
    return (this.form.value.locations ?? []).includes(location);
  }

  public toggleLocation(location: string): void {
    const current = this.form.value.locations ?? [];

    if (current.includes(location)) {
      this.form.patchValue({ locations: current.filter((item) => item !== location) });
    } else {
      this.form.patchValue({ locations: [...current, location] });
    }
  }

  public isNeedSelected(need: string): boolean {
    return (this.form.value.needs ?? []).includes(need);
  }

  public toggleNeed(need: string): void {
    const current = this.form.value.needs ?? [];

    if (current.includes(need)) {
      this.form.patchValue({ needs: current.filter((item) => item !== need) });
    } else {
      this.form.patchValue({ needs: [...current, need] });
    }
  }

  public async onSubmit(): Promise<void> {
    if (this.form.invalid || this.isSubmitting) {
      return;
    }

    this.isSubmitting = true;
    this.saveError = '';

    const formData: IResourceFormData = {
      title: this.form.value.title!,
      description: this.form.value.description!,
      link: this.form.value.link ?? '',
      email: this.form.value.email ?? '',
      stage: this.form.value.stage!,
      status: this.form.value.status as 'draft' | 'published',
      industries: this.form.value.industries ?? [],
      locations: this.form.value.locations ?? [],
      communities: this.form.value.communities ?? [],
      needs: this.form.value.needs ?? []
    };

    try {
      if (this.isNew) {
        const newId = await this._adminService.createResource(formData);
        await this._router.navigate(['/admin/resources', newId], { replaceUrl: true });
        this.isNew = false;
        this.resourceId = newId;
      } else {
        await this._adminService.updateResource(this.resourceId, formData);
      }
    } catch {
      this.saveError = 'Failed to save resource. Please try again.';
    } finally {
      this.isSubmitting = false;
    }
  }

  public openDeleteConfirm(): void {
    const dialogRef = this._dialog.open(ConfirmDeleteDialogComponent, {
      data: { title: this.form.value.title },
      width: '380px'
    });

    dialogRef.afterClosed().subscribe(async (confirmed: boolean) => {
      if (confirmed) {
        await this._deleteResource();
      }
    });
  }

  public goBack(): void {
    this._router.navigate(['/admin/resources']);
  }

  private async _loadResource(id: string): Promise<void> {
    this.isLoading = true;

    try {
      const resource = await this._adminService.getResource(id);

      this.form.patchValue({
        title: resource.title,
        description: resource.description,
        link: resource.link ?? '',
        email: resource.email ?? '',
        stage: resource.stage,
        status: resource.status,
        industries: resource.industries ?? [],
        locations: resource.locations ?? [],
        communities: resource.communities ?? [],
        needs: resource.needs ?? []
      });
    } catch {
      this.saveError = 'Failed to load resource.';
    } finally {
      this.isLoading = false;
    }
  }

  private async _deleteResource(): Promise<void> {
    this.isDeleting = true;

    try {
      await this._adminService.deleteResource(this.resourceId);
      await this._router.navigate(['/admin/resources']);
    } catch {
      this.saveError = 'Failed to delete resource. Please try again.';
      this.isDeleting = false;
    }
  }
}
