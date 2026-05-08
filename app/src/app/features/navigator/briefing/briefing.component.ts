import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { LowerCasePipe } from '@angular/common';
import { Subscription } from 'rxjs';
import { Auth } from '@angular/fire/auth';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { SidePanelComponent } from '@app/shared/components/side-panel/side-panel.component';
import { AlertBannerComponent } from '@app/shared/components/alert-banner/alert-banner.component';
import { ChatDockComponent } from '../chat-dock/chat-dock.component';
import { EmailBriefingComponent } from '../email-briefing/email-briefing.component';
import { NavigatorService } from '../services/navigator.service';
import {
  INTAKE_STAGE_OPTIONS,
  INTAKE_INDUSTRY_OPTIONS,
  INTAKE_COUNTY_OPTIONS,
  INTAKE_NEEDS_OPTIONS,
  INTAKE_URGENCY_OPTIONS
} from '../navigator.constants';

type BriefingState = 'preparing' | 'loading' | 'ready' | 'error';
type PickerToken = 'stage' | 'industries' | 'county' | 'needs' | 'urgency';

const PREPARING_MESSAGES = [
  'Reading your situation…',
  'Filtering 213 programs…',
  'Ranking the top matches…',
  'Drafting your next moves…'
];

interface IDisplayRecommendation {
  resourceId: string;
  tier: 'most-relevant' | 'worth-knowing' | 'save-for-later';
  rationale: string;
  resource: StartupState.Firestore.Resource.IResource & { id: string };
}

@Component({
  selector: 'ss-briefing',
  standalone: true,
  imports: [
    RouterLink,
    LowerCasePipe,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    SidePanelComponent,
    AlertBannerComponent,
    ChatDockComponent,
    EmailBriefingComponent
  ],
  templateUrl: './briefing.component.html',
  styleUrl: './briefing.component.scss'
})
export class BriefingComponent implements OnInit, OnDestroy {
  private readonly _route = inject(ActivatedRoute);
  private readonly _router = inject(Router);
  private readonly _auth = inject(Auth);
  private readonly _navigatorService = inject(NavigatorService);

  public readonly stageOptions = INTAKE_STAGE_OPTIONS;
  public readonly industryOptions = INTAKE_INDUSTRY_OPTIONS;
  public readonly countyOptions = INTAKE_COUNTY_OPTIONS;
  public readonly needsOptions = INTAKE_NEEDS_OPTIONS;
  public readonly urgencyOptions = INTAKE_URGENCY_OPTIONS;

  public state: BriefingState = 'loading';
  public preparingMessageIndex = 0;
  public sessionId = '';
  public shortId = '';
  public sessionDate = '';
  public profile: StartupState.Firestore.Profile.IProfile | null = null;
  public isOwner = false;
  public linkCopied = false;
  public emailPanelOpen = false;

  public summary = '';
  public mostRelevant: IDisplayRecommendation[] = [];
  public worthKnowing: IDisplayRecommendation[] = [];
  public saveForLater: IDisplayRecommendation[] = [];

  public errorMessage = '';
  public activePicker: PickerToken | null = null;

  private _preparingInterval?: ReturnType<typeof setInterval>;
  private _routeSub?: Subscription;
  private _linkCopiedTimeout?: ReturnType<typeof setTimeout>;

  public get preparingMessage(): string {
    return PREPARING_MESSAGES[this.preparingMessageIndex];
  }

  public ngOnInit(): void {
    this._routeSub = this._route.paramMap.subscribe((params) => {
      const id = params.get('id');

      if (id === 'new') {
        this._runPreparing();
      } else if (id) {
        this._loadSession(id);
      } else {
        this._router.navigate(['/intake']);
      }
    });
  }

  public ngOnDestroy(): void {
    this._clearTimers();
    this._routeSub?.unsubscribe();
  }

  public urgencyLabel(urgency: string): string {
    return this.urgencyOptions.find((option) => option.value === urgency)?.label ?? urgency;
  }

  public openPicker(token: PickerToken): void {
    this.activePicker = token;
  }

  public closePicker(): void {
    this.activePicker = null;
  }

  public async copyShareLink(): Promise<void> {
    const url = window.location.href;

    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const tempInput = document.createElement('input');
      tempInput.value = url;
      document.body.appendChild(tempInput);
      tempInput.select();
      document.execCommand('copy');
      document.body.removeChild(tempInput);
    }

    this.linkCopied = true;

    if (this._linkCopiedTimeout) {
      clearTimeout(this._linkCopiedTimeout);
    }

    this._linkCopiedTimeout = setTimeout(() => {
      this.linkCopied = false;
    }, 2000);
  }

  public openEmailPanel(): void {
    this.emailPanelOpen = true;
  }

  public closeEmailPanel(): void {
    this.emailPanelOpen = false;
  }

  public scrollToCard(resourceId: string): void {
    const cardEl = document.getElementById(`resource-${resourceId}`);

    if (!cardEl) {
      return;
    }

    cardEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    cardEl.classList.add('card-pulse');

    setTimeout(() => {
      cardEl.classList.remove('card-pulse');
    }, 1200);
  }

  public async selectStage(stage: string): Promise<void> {
    if (!this.profile) {
      return;
    }

    this.profile = { ...this.profile, stage: stage as StartupState.Firestore.Profile.FounderStage };
    this.closePicker();
    await this._rerun();
  }

  public toggleIndustry(industry: string): void {
    if (!this.profile) {
      return;
    }

    const current = this.profile.industries;

    if (current.includes(industry)) {
      this.profile = { ...this.profile, industries: current.filter((item) => item !== industry) };
    } else {
      this.profile = { ...this.profile, industries: [...current, industry] };
    }
  }

  public async applyIndustries(): Promise<void> {
    this.closePicker();
    await this._rerun();
  }

  public async selectCounty(county: string): Promise<void> {
    if (!this.profile) {
      return;
    }

    this.profile = { ...this.profile, county };
    this.closePicker();
    await this._rerun();
  }

  public toggleNeed(need: string): void {
    if (!this.profile) {
      return;
    }

    const current = this.profile.needs;

    if (current.includes(need)) {
      this.profile = { ...this.profile, needs: current.filter((item) => item !== need) };
    } else {
      this.profile = { ...this.profile, needs: [...current, need] };
    }
  }

  public async applyNeeds(): Promise<void> {
    this.closePicker();
    await this._rerun();
  }

  public async selectUrgency(urgency: string): Promise<void> {
    if (!this.profile) {
      return;
    }

    this.profile = {
      ...this.profile,
      urgency: urgency as StartupState.Firestore.Profile.FounderUrgency
    };
    this.closePicker();
    await this._rerun();
  }

  private async _runPreparing(): Promise<void> {
    this.state = 'preparing';
    this.preparingMessageIndex = 0;
    this._clearTimers();

    this._preparingInterval = setInterval(() => {
      this.preparingMessageIndex = (this.preparingMessageIndex + 1) % PREPARING_MESSAGES.length;
    }, 750);

    const uid = this._auth.currentUser?.uid;

    if (!uid) {
      this._clearTimers();
      this.errorMessage = 'Authentication required. Please refresh and try again.';
      this.state = 'error';

      return;
    }

    try {
      const response = await this._navigatorService.recommend(uid);
      this._clearTimers();
      await this._router.navigate(['/b', response.sessionId], { replaceUrl: true });
    } catch {
      this._clearTimers();
      this.errorMessage = 'Failed to generate your briefing. Please try again.';
      this.state = 'error';
    }
  }

  private async _loadSession(sessionId: string): Promise<void> {
    this.state = 'loading';

    try {
      const { session, resources } = await this._navigatorService.getSessionWithResources(sessionId);

      this.sessionId = session.id;
      this.shortId = session.id.substring(0, 6).toUpperCase();
      this.profile = session.profileSnapshot;
      this.summary = session.summary ?? '';

      const currentUid = this._auth.currentUser?.uid;
      this.isOwner = !!currentUid && currentUid === session.uid;

      const createdAtTs = session.createdAt as StartupState.Firestore.Timestamp;
      const createdAtDate = createdAtTs?.toDate ? createdAtTs.toDate() : new Date();
      this.sessionDate = createdAtDate.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });

      const allRecs: IDisplayRecommendation[] = session.recommendations
        .map((rec) => {
          const resource = resources.get(rec.resourceId);

          if (!resource) {
            return null;
          }

          return { ...rec, resource };
        })
        .filter((rec): rec is IDisplayRecommendation => rec !== null);

      this.mostRelevant = allRecs.filter((r) => r.tier === 'most-relevant');
      this.worthKnowing = allRecs.filter((r) => r.tier === 'worth-knowing');
      this.saveForLater = allRecs.filter((r) => r.tier === 'save-for-later');

      this.state = 'ready';
    } catch {
      this.errorMessage = 'Could not load this briefing. Please try starting over.';
      this.state = 'error';
    }
  }

  private async _rerun(): Promise<void> {
    if (!this.profile) {
      return;
    }

    await this._navigatorService.saveProfile({
      stage: this.profile.stage,
      industries: this.profile.industries,
      county: this.profile.county,
      needs: this.profile.needs,
      urgency: this.profile.urgency
    });

    await this._runPreparing();
  }

  private _clearTimers(): void {
    if (this._preparingInterval) {
      clearInterval(this._preparingInterval);
      this._preparingInterval = undefined;
    }

    if (this._linkCopiedTimeout) {
      clearTimeout(this._linkCopiedTimeout);
      this._linkCopiedTimeout = undefined;
    }
  }
}
