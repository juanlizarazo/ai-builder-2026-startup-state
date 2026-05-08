import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Functions, httpsCallable } from '@angular/fire/functions';

import { SidePanelComponent } from '@app/shared/components/side-panel/side-panel.component';
import { AlertBannerComponent } from '@app/shared/components/alert-banner/alert-banner.component';

interface ISendEmailRequest {
  sessionId: string;
  toEmail: string;
}

interface ISendEmailResponse {
  success: boolean;
}

@Component({
  selector: 'ss-email-briefing',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    SidePanelComponent,
    AlertBannerComponent
  ],
  templateUrl: './email-briefing.component.html',
  styleUrl: './email-briefing.component.scss'
})
export class EmailBriefingComponent {
  private readonly _fb = inject(FormBuilder);
  private readonly _functions = inject(Functions);

  @Input() public sessionId = '';
  @Input() public isOpen = false;
  @Output() public closed = new EventEmitter<void>();

  public isSubmitting = false;
  public saveError = '';
  public didSend = false;

  public readonly form = this._fb.group({
    email: ['', [Validators.required, Validators.email]]
  });

  public onClose(): void {
    if (!this.isSubmitting) {
      this.form.reset();
      this.saveError = '';
      this.didSend = false;
      this.closed.emit();
    }
  }

  public async onSubmit(): Promise<void> {
    if (this.form.invalid || this.isSubmitting) {
      return;
    }

    this.isSubmitting = true;
    this.saveError = '';

    try {
      const callable = httpsCallable<ISendEmailRequest, ISendEmailResponse>(
        this._functions,
        'sendBriefingEmail'
      );

      await callable({
        sessionId: this.sessionId,
        toEmail: this.form.value.email!
      });

      this.didSend = true;
    } catch {
      this.saveError = 'Failed to send email. Please try again.';
    } finally {
      this.isSubmitting = false;
    }
  }
}
