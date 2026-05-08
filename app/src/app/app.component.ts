import { Component } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';

import { Layout } from '@app/core';
import { PublicLayoutComponent } from './shared/layouts/public-layout/public-layout.component';
import { MainLayoutComponent } from './shared/layouts/main-layout/main-layout.component';

@Component({
  selector: 'ss-root',
  imports: [PublicLayoutComponent, MainLayoutComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  public layout: Layout | null = null;

  constructor(
    private readonly _router: Router,
    private readonly _activatedRoute: ActivatedRoute
  ) {
    this._router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        map(() => {
          let route = this._activatedRoute.firstChild;
          let layoutData: Layout | undefined;

          while (route) {
            if (route.snapshot.data['layout']) {
              layoutData = route.snapshot.data['layout'];
            }
            route = route.firstChild;
          }

          return layoutData || Layout.Main;
        })
      )
      .subscribe((layout) => {
        this.layout = layout;
      });
  }
}
