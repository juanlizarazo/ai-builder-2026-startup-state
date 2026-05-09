import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Functions, httpsCallable } from '@angular/fire/functions';
import { Auth } from '@angular/fire/auth';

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
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    SidePanelComponent,
    AlertBannerComponent
  ],
  templateUrl: './email-briefing.component.html',
  styleUrl: './email-briefing.component.scss'
})
export class EmailBriefingComponent {
  private readonly _functions = inject(Functions);
  private readonly _auth = inject(Auth);

  @Input() public sessionId = '';
  @Input() public isOpen = false;
  @Output() public closed = new EventEmitter<void>();

  public isSubmitting = false;
  public saveError = '';
  public didSend = false;

  public get userEmail(): string {
    return this._auth.currentUser?.email ?? '';
  }

  public onClose(): void {
    if (!this.isSubmitting) {
      this.saveError = '';
      this.didSend = false;
      this.closed.emit();
    }
  }

  public async onSend(): Promise<void> {
    if (!this.userEmail || this.isSubmitting) {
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
        toEmail: this.userEmail
      });

      this.didSend = true;
    } catch {
      this.saveError = 'Failed to send email. Please try again.';
    } finally {
      this.isSubmitting = false;
    }
  }
}
