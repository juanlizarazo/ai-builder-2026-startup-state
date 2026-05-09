import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Auth } from '@angular/fire/auth';

import { AlertBannerComponent } from '@app/shared/components/alert-banner/alert-banner.component';
import { ClaimService } from '../services/claim.service';

interface IDialogData {
  companyId: string;
  companyName: string;
}

@Component({
  selector: 'ss-claim-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    AlertBannerComponent
  ],
  templateUrl: './claim-dialog.component.html',
  styleUrl: './claim-dialog.component.scss'
})
export class ClaimDialogComponent {
  private readonly _fb = inject(FormBuilder);
  private readonly _router = inject(Router);
  private readonly _dialogRef = inject(MatDialogRef<ClaimDialogComponent>);
  private readonly _claimService = inject(ClaimService);
  private readonly _auth = inject(Auth);

  public readonly data = inject<IDialogData>(MAT_DIALOG_DATA);

  public isSubmitting = false;
  public isSuccess = false;
  public saveError = '';

  public readonly form = this._fb.group({
    claimerRole: ['', Validators.required]
  });

  public get claimerEmail(): string {
    return this._auth.currentUser?.email ?? '';
  }

  public get claimerName(): string {
    return this._auth.currentUser?.displayName || this._auth.currentUser?.email || '';
  }

  public async onSubmit(): Promise<void> {
    if (this.form.invalid || this.isSubmitting) {
      return;
    }

    this.isSubmitting = true;
    this.saveError = '';

    try {
      const result = await this._claimService.requestClaim({
        companyId: this.data.companyId,
        claimerName: this.claimerName,
        claimerRole: this.form.value.claimerRole!,
        claimerEmail: this.claimerEmail
      });

      if (result.autoApproved && result.companyId) {
        this._dialogRef.close();
        await this._router.navigate(['/companies', result.companyId, 'edit']);

        return;
      }

      this.isSuccess = true;
    } catch (error: unknown) {
      this.saveError = this._parseError(error);
    } finally {
      this.isSubmitting = false;
    }
  }

  public onClose(): void {
    this._dialogRef.close();
  }

  private _parseError(error: unknown): string {
    if (typeof error === 'object' && error !== null && 'message' in error) {
      const message = (error as { message: string }).message;

      if (message.includes('already-exists') || message.includes('pending claim')) {
        return 'You already have a pending claim for this company. Check your email for the verification link.';
      }

      if (message.includes('already been claimed')) {
        return 'This company has already been claimed by someone else.';
      }
    }

    return 'Failed to submit claim. Please try again.';
  }
}
