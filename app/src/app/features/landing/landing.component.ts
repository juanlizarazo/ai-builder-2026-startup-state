import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { MetricsService } from '@app/core/services/metrics.service';

@Component({
  selector: 'ss-landing',
  standalone: true,
  imports: [MatButtonModule, MatIconModule],
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.scss'
})
export class LandingComponent implements OnInit, OnDestroy {
  private readonly _router = inject(Router);
  private readonly _metricsService = inject(MetricsService);

  public briefingsCount = 0;

  private _metricsSub?: Subscription;

  public ngOnInit(): void {
    this._metricsSub = this._metricsService.briefingsCount().subscribe((count) => {
      this.briefingsCount = count;
    });
  }

  public ngOnDestroy(): void {
    this._metricsSub?.unsubscribe();
  }

  public startBriefing(): void {
    this._router.navigate(['/intake']);
  }

  public exploreMap(): void {
    this._router.navigate(['/map']);
  }
}
