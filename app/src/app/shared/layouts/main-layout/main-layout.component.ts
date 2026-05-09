import { Component, inject, OnInit } from '@angular/core';
import { MatSidenav, MatSidenavModule } from '@angular/material/sidenav';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { Router, RouterModule, RouterOutlet } from '@angular/router';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Auth } from '@angular/fire/auth';

import { LoadingService } from '@app/core/services/loading.service';
import { AuthService } from '@app/core/services/auth.service';

@Component({
  selector: 'ss-main-layout',
  imports: [
    MatToolbarModule,
    MatSidenavModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
    MatMenuModule,
    MatDividerModule,
    RouterModule,
    MatProgressBarModule,
    MatTooltipModule
  ],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.scss'
})
export class MainLayoutComponent implements OnInit {
  public isSidenavOpen = false;
  public sidenavMode: 'side' | 'over' | 'push' = 'side';

  public readonly loadingService = inject(LoadingService);
  private readonly _breakpointObserver = inject(BreakpointObserver);
  private readonly _auth = inject(Auth);
  private readonly _authService = inject(AuthService);
  private readonly _router = inject(Router);

  public get userName(): string {
    return this._auth.currentUser?.displayName ?? '';
  }

  public get userEmail(): string {
    return this._auth.currentUser?.email ?? '';
  }

  public get userInitials(): string {
    const name = this._auth.currentUser?.displayName;

    if (name) {
      return name.charAt(0).toUpperCase();
    }

    const email = this._auth.currentUser?.email;

    if (email) {
      return email.charAt(0).toUpperCase();
    }

    return '?';
  }

  public ngOnInit(): void {
    this._breakpointObserver.observe([Breakpoints.Handset]).subscribe((result) => {
      if (result.matches) {
        this.sidenavMode = 'push';
        this.isSidenavOpen = false;
      } else {
        this.sidenavMode = 'side';
        this.isSidenavOpen = true;
      }
    });
  }

  public toggleSidenav(sidenav: MatSidenav): void {
    this.isSidenavOpen = !this.isSidenavOpen;
    this.isSidenavOpen ? sidenav.open() : sidenav.close();
  }

  public async closeSidenav(sidenav: MatSidenav): Promise<void> {
    if (this.sidenavMode === 'push') {
      await sidenav.close();
    }
  }

  public async signOut(): Promise<void> {
    await this._authService.signOut();
    await this._router.navigate(['/']);
  }
}
