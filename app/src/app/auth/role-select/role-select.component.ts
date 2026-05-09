import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Auth } from '@angular/fire/auth';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

export const HACKATHON_ROLE_KEY = 'hackathon_role';

@Component({
  selector: 'ss-role-select',
  standalone: true,
  imports: [MatButtonModule, MatIconModule],
  templateUrl: './role-select.component.html',
  styleUrl: './role-select.component.scss'
})
export class RoleSelectComponent implements OnInit {
  public displayName = '';
  private _redirectTo = '/';

  private readonly _auth = inject(Auth);
  private readonly _router = inject(Router);
  private readonly _route = inject(ActivatedRoute);

  public ngOnInit(): void {
    this._redirectTo = this._route.snapshot.queryParamMap.get('redirectTo') ?? '/';
    this.displayName = this._auth.currentUser?.displayName || this._auth.currentUser?.email || '';
  }

  public async selectAdmin(): Promise<void> {
    localStorage.setItem(HACKATHON_ROLE_KEY, 'admin');
    await this._router.navigateByUrl(this._redirectTo);
  }

  public async selectUser(): Promise<void> {
    localStorage.setItem(HACKATHON_ROLE_KEY, 'user');
    await this._router.navigateByUrl(this._redirectTo);
  }
}
