import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Auth } from '@angular/fire/auth';
import { Firestore, collection, getDocs, orderBy, query, where } from '@angular/fire/firestore';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { LoadingService } from '@app/core/services/loading.service';

interface IBriefingCard {
  id: string;
  kind: 'founder' | 'investor';
  summary?: string;
  profileLabel: string;
  createdAt: Date;
}

@Component({
  selector: 'ss-briefings',
  standalone: true,
  imports: [DatePipe, RouterLink, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './briefings.component.html',
  styleUrl: './briefings.component.scss'
})
export class BriefingsComponent implements OnInit, OnDestroy {
  public briefings: IBriefingCard[] = [];
  public isLoading = true;
  public errorMessage = '';

  private readonly _auth = inject(Auth);
  private readonly _firestore = inject(Firestore);
  private readonly _loadingService = inject(LoadingService);

  public ngOnInit(): void {
    this._loadingService.show();
    this._loadBriefings();
  }

  public ngOnDestroy(): void {
    this._loadingService.hide();
  }

  private async _loadBriefings(): Promise<void> {
    const uid = this._auth.currentUser?.uid;

    if (!uid) {
      this.isLoading = false;
      this._loadingService.hide();

      return;
    }

    try {
      const sessionsRef = collection(this._firestore, 'sessions');
      const sessionsQuery = query(
        sessionsRef,
        where('uid', '==', uid),
        orderBy('createdAt', 'desc')
      );
      const snap = await getDocs(sessionsQuery);

      this.briefings = snap.docs.map((docSnapshot) => {
        const data = docSnapshot.data() as StartupState.Firestore.Session.ISession;
        const kind = data.kind ?? 'founder';
        const ts = data.createdAt as StartupState.Firestore.Timestamp;
        const createdAt = ts?.toDate ? ts.toDate() : new Date();
        let profileLabel = '';

        if (kind === 'founder') {
          const founderData = data as StartupState.Firestore.Session.IFounderSession;
          const profile = founderData.profileSnapshot;
          profileLabel = `${profile.stage} · ${profile.county} County`;
        } else {
          const investorData = data as StartupState.Firestore.Session.IInvestorSession;
          const profile = investorData.profileSnapshot;
          profileLabel = `${profile.sectors.slice(0, 2).join(', ')} · ${profile.stages.slice(0, 2).join(', ')}`;
        }

        return {
          id: docSnapshot.id,
          kind,
          summary: data.summary,
          profileLabel,
          createdAt
        };
      });
    } catch {
      this.errorMessage = 'Could not load your blueprints. Please try again.';
    } finally {
      this.isLoading = false;
      this._loadingService.hide();
    }
  }
}
