import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';

import { AuthService } from '@app/core/services/auth.service';
import { HACKATHON_ROLE_KEY } from '@app/auth/role-select/role-select.component';

@Component({
  selector: 'ss-public-layout',
  standalone: true,
  imports: [RouterModule, MatButtonModule, MatIconModule, MatMenuModule],
  templateUrl: './public-layout.component.html',
  styleUrl: './public-layout.component.scss'
})
export class PublicLayoutComponent implements OnInit, OnDestroy {
  public isAuthenticated = false;
  public isAdmin = false;
  public userInitials = '';
  public userEmail = '';

  private readonly _authService = inject(AuthService);
  private readonly _router = inject(Router);
  private _authSub?: Subscription;
  private _navSub?: Subscription;

  public ngOnInit(): void {
    this._navSub = this._router.events.pipe(
      filter((event) => event instanceof NavigationEnd)
    ).subscribe(() => {
      this.isAdmin = this.isAuthenticated && localStorage.getItem(HACKATHON_ROLE_KEY) === 'admin';
    });

    this._authSub = this._authService.user$.subscribe((user) => {
      this.isAuthenticated = !!user && !user.isAnonymous;
      this.isAdmin = this.isAuthenticated && localStorage.getItem(HACKATHON_ROLE_KEY) === 'admin';
      this.userEmail = user?.email ?? '';

      const name = user?.displayName;

      if (name) {
        this.userInitials = name.charAt(0).toUpperCase();
      } else if (user?.email) {
        this.userInitials = user.email.charAt(0).toUpperCase();
      } else {
        this.userInitials = '';
      }
    });
  }

  public ngOnDestroy(): void {
    this._authSub?.unsubscribe();
    this._navSub?.unsubscribe();
  }

  public async signOut(): Promise<void> {
    await this._authService.signOut();
    await this._router.navigate(['/']);
  }
}
