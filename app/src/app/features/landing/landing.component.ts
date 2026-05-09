import { Component, OnDestroy, OnInit, AfterViewInit, inject, ElementRef, ViewChild } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { MetricsService } from '@app/core/services/metrics.service';

@Component({
  selector: 'ss-landing',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, RouterModule],
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.scss'
})
export class LandingComponent implements OnInit, OnDestroy, AfterViewInit {
  private readonly _router = inject(Router);
  private readonly _metricsService = inject(MetricsService);

  @ViewChild('ecosystemSection') private readonly _ecosystemSection!: ElementRef;

  public briefingsCount = 0;
  public resourcesCount = 0;
  public companiesCount = 0;

  private readonly _resourcesTarget = 213;
  private readonly _companiesTarget = 223;

  private _metricsSub?: Subscription;
  private _observer?: IntersectionObserver;

  public ngOnInit(): void {
    this._metricsSub = this._metricsService.briefingsCount().subscribe((count) => {
      this.briefingsCount = count;
    });
  }

  public ngAfterViewInit(): void {
    this._observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            this._runCountUp();
            this._observer?.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.3 }
    );

    if (this._ecosystemSection?.nativeElement) {
      this._observer.observe(this._ecosystemSection.nativeElement);
    }
  }

  public ngOnDestroy(): void {
    this._metricsSub?.unsubscribe();
    this._observer?.disconnect();
  }

  public startBriefing(): void {
    this._router.navigate(['/intake']);
  }

  public exploreMap(): void {
    this._router.navigate(['/map']);
  }

  private _runCountUp(): void {
    const duration = 1800;
    const steps = 60;
    const intervalMs = duration / steps;

    let step = 0;
    const timer = setInterval(() => {
      step++;
      const progress = step / steps;
      const eased = 1 - Math.pow(1 - progress, 3);

      this.resourcesCount = Math.round(eased * this._resourcesTarget);
      this.companiesCount = Math.round(eased * this._companiesTarget);

      if (step >= steps) {
        clearInterval(timer);
        this.resourcesCount = this._resourcesTarget;
        this.companiesCount = this._companiesTarget;
      }
    }, intervalMs);
  }
}
