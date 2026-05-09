import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { LowerCasePipe } from '@angular/common';
import { Subscription } from 'rxjs';
import { Auth } from '@angular/fire/auth';
import { Firestore, doc, getDoc } from '@angular/fire/firestore';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { SidePanelComponent } from '@app/shared/components/side-panel/side-panel.component';
import { AlertBannerComponent } from '@app/shared/components/alert-banner/alert-banner.component';
import { ChatDockComponent } from '../chat-dock/chat-dock.component';
import { SaveBriefingComponent } from '../save-briefing/save-briefing.component';
import { EmailBriefingComponent } from '../email-briefing/email-briefing.component';
import { NavigatorService } from '../services/navigator.service';
import { AuthService } from '@app/core/services/auth.service';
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

const INVESTOR_PREPARING_MESSAGES = [
  'Reading your focus…',
  'Scanning 223 companies…',
  'Ranking the top matches…',
  'Building your view…'
];

interface IDisplayRecommendation {
  resourceId: string;
  tier: 'most-relevant' | 'worth-knowing' | 'save-for-later';
  rationale: string;
  resource: StartupState.Firestore.Resource.IResource & { id: string };
}

interface IDisplayCompanyRecommendation {
  companyId: string;
  tier: 'most-aligned' | 'worth-watching' | 'adjacent';
  rationale: string;
  company: StartupState.Firestore.Company.ICompany & { id: string };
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
    SaveBriefingComponent,
    EmailBriefingComponent
  ],
  templateUrl: './briefing.component.html',
  styleUrl: './briefing.component.scss'
})
export class BriefingComponent implements OnInit, OnDestroy {
  private readonly _route = inject(ActivatedRoute);
  private readonly _router = inject(Router);
  private readonly _auth = inject(Auth);
  private readonly _firestore = inject(Firestore);
  private readonly _navigatorService = inject(NavigatorService);
  private readonly _authService = inject(AuthService);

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
  public profile: StartupState.Firestore.Profile.IFounderProfile | null = null;
  public investorProfile: StartupState.Firestore.Profile.IInvestorProfile | null = null;
  public isOwner = false;
  public linkCopied = false;
  public isAnonymous = true;
  public isSaved = false;
  public isSavePanelOpen = false;
  public isEmailPanelOpen = false;
  public isInvestorSession = false;

  public summary = '';
  public mostRelevant: IDisplayRecommendation[] = [];
  public worthKnowing: IDisplayRecommendation[] = [];
  public saveForLater: IDisplayRecommendation[] = [];

  public mostAligned: IDisplayCompanyRecommendation[] = [];
  public worthWatching: IDisplayCompanyRecommendation[] = [];
  public adjacent: IDisplayCompanyRecommendation[] = [];

  public errorMessage = '';
  public activePicker: PickerToken | null = null;

  private _preparingTimeouts: ReturnType<typeof setTimeout>[] = [];
  private _routeSub?: Subscription;
  private _authSub?: Subscription;
  private _linkCopiedTimeout?: ReturnType<typeof setTimeout>;

  public get preparingMessage(): string {
    const messages = this.isInvestorSession ? INVESTOR_PREPARING_MESSAGES : PREPARING_MESSAGES;

    return messages[this.preparingMessageIndex];
  }

  public ngOnInit(): void {
    this._authSub = this._authService.isAnonymous$.subscribe((anonymous) => {
      this.isAnonymous = anonymous;
    });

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
    this._authSub?.unsubscribe();
  }

  public urgencyLabel(urgency: string): string {
    return this.urgencyOptions.find((option) => option.value === urgency)?.label ?? urgency;
  }

  public checkSizeLabel(checkSize: string): string {
    const labels: Record<string, string> = {
      'lt50k': '< $50k',
      '50k-250k': '$50k – $250k',
      '250k-1m': '$250k – $1M',
      '1m-plus': '$1M+'
    };

    return labels[checkSize] ?? checkSize;
  }

  public openPicker(token: PickerToken): void {
    this.activePicker = token;
  }

  public closePicker(): void {
    this.activePicker = null;
  }

  public openSavePanel(): void {
    this.isSavePanelOpen = true;
  }

  public onSavePanelClosed(): void {
    this.isSavePanelOpen = false;
    this.isSaved = !this._auth.currentUser?.isAnonymous;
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

    const messagePacing = [1800, 1800, 2200];
    let elapsed = 0;

    for (let i = 1; i < PREPARING_MESSAGES.length; i++) {
      elapsed += messagePacing[i - 1];
      this._preparingTimeouts.push(setTimeout(() => {
        this.preparingMessageIndex = i;
      }, elapsed));
    }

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
      const session = await this._navigatorService.getSession(sessionId);

      this.sessionId = session.id ?? sessionId;
      this.shortId = this.sessionId.substring(0, 6).toUpperCase();

      const currentUid = this._auth.currentUser?.uid;
      this.isOwner = !!currentUid && currentUid === session.uid;
      this.isSaved = this.isOwner && !this.isAnonymous;

      const createdAtTs = session.createdAt as StartupState.Firestore.Timestamp;
      const createdAtDate = createdAtTs?.toDate ? createdAtTs.toDate() : new Date();
      this.sessionDate = createdAtDate.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });

      this.summary = session.summary ?? '';
      this.isInvestorSession = session.kind === 'investor';

      if (session.kind === 'investor') {
        this.investorProfile = session.profileSnapshot as StartupState.Firestore.Profile.IInvestorProfile;
        await this._loadCompanyRecommendations(session as StartupState.Firestore.Session.IInvestorSession);
      } else {
        this.profile = session.profileSnapshot as StartupState.Firestore.Profile.IFounderProfile;
        await this._loadResourceRecommendations(session as StartupState.Firestore.Session.IFounderSession);
      }

      this.state = 'ready';
    } catch {
      this.errorMessage = 'Could not load this briefing. Please try starting over.';
      this.state = 'error';
    }
  }

  private async _loadResourceRecommendations(
    session: StartupState.Firestore.Session.IFounderSession
  ): Promise<void> {
    const resourceIds = session.recommendations.map((rec) => rec.resourceId);
    const resourceMap = new Map<string, StartupState.Firestore.Resource.IResource & { id: string }>();

    await Promise.all(
      resourceIds.map(async (resourceId) => {
        const resourceRef = doc(this._firestore, 'resources', resourceId);
        const resourceSnap = await getDoc(resourceRef);

        if (resourceSnap.exists()) {
          resourceMap.set(resourceId, {
            id: resourceSnap.id,
            ...(resourceSnap.data() as StartupState.Firestore.Resource.IResource)
          });
        }
      })
    );

    const allRecs: IDisplayRecommendation[] = session.recommendations
      .map((rec) => {
        const resource = resourceMap.get(rec.resourceId);

        if (!resource) {
          return null;
        }

        return { ...rec, resource };
      })
      .filter((rec): rec is IDisplayRecommendation => rec !== null);

    this.mostRelevant = allRecs.filter((r) => r.tier === 'most-relevant');
    this.worthKnowing = allRecs.filter((r) => r.tier === 'worth-knowing');
    this.saveForLater = allRecs.filter((r) => r.tier === 'save-for-later');
  }

  private async _loadCompanyRecommendations(
    session: StartupState.Firestore.Session.IInvestorSession
  ): Promise<void> {
    const companyIds = session.recommendations.map((rec) => rec.companyId);
    const companyMap = new Map<string, StartupState.Firestore.Company.ICompany & { id: string }>();

    await Promise.all(
      companyIds.map(async (companyId) => {
        const companyRef = doc(this._firestore, 'companies', companyId);
        const companySnap = await getDoc(companyRef);

        if (companySnap.exists()) {
          companyMap.set(companyId, {
            id: companySnap.id,
            ...(companySnap.data() as StartupState.Firestore.Company.ICompany)
          });
        }
      })
    );

    const allRecs: IDisplayCompanyRecommendation[] = session.recommendations
      .map((rec) => {
        const company = companyMap.get(rec.companyId);

        if (!company) {
          return null;
        }

        return { ...rec, company };
      })
      .filter((rec): rec is IDisplayCompanyRecommendation => rec !== null);

    this.mostAligned = allRecs.filter((r) => r.tier === 'most-aligned');
    this.worthWatching = allRecs.filter((r) => r.tier === 'worth-watching');
    this.adjacent = allRecs.filter((r) => r.tier === 'adjacent');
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
    this._preparingTimeouts.forEach((timeout) => clearTimeout(timeout));
    this._preparingTimeouts = [];

    if (this._linkCopiedTimeout) {
      clearTimeout(this._linkCopiedTimeout);
      this._linkCopiedTimeout = undefined;
    }
  }
}
