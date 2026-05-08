import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { AlertBannerComponent } from '@app/shared/components/alert-banner/alert-banner.component';
import { AdminService, IAdminResource, ResourceStatus } from '../../services/admin.service';

@Component({
  selector: 'ss-admin-resources-list',
  standalone: true,
  imports: [
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    MatTableModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    AlertBannerComponent
  ],
  templateUrl: './resources-list.component.html',
  styleUrl: './resources-list.component.scss'
})
export class ResourcesListComponent implements OnInit, OnDestroy {
  private readonly _router = inject(Router);
  private readonly _adminService = inject(AdminService);

  public readonly displayedColumns = ['title', 'stage', 'status', 'industries', 'actions'];

  public resources: IAdminResource[] = [];
  public filteredResources: IAdminResource[] = [];
  public isLoading = true;
  public loadError = '';

  public searchQuery = '';
  public statusFilter: ResourceStatus | '' = '';

  private _resourcesSub?: Subscription;

  public ngOnInit(): void {
    this._resourcesSub = this._adminService.listResources().subscribe({
      next: (resources) => {
        this.resources = resources;
        this._applyFilters();
        this.isLoading = false;
      },
      error: () => {
        this.loadError = 'Failed to load resources. Please refresh.';
        this.isLoading = false;
      }
    });
  }

  public ngOnDestroy(): void {
    this._resourcesSub?.unsubscribe();
  }

  public onSearchChange(): void {
    this._applyFilters();
  }

  public onStatusFilterChange(): void {
    this._applyFilters();
  }

  public navigateToNew(): void {
    this._router.navigate(['/admin/resources/new']);
  }

  public navigateToEdit(id: string): void {
    this._router.navigate(['/admin/resources', id]);
  }

  public statusLabel(status: string): string {
    return status === 'published' ? 'Published' : 'Draft';
  }

  private _applyFilters(): void {
    let filtered = [...this.resources];

    if (this.statusFilter) {
      filtered = filtered.filter((resource) => resource.status === this.statusFilter);
    }

    if (this.searchQuery.trim()) {
      const query = this.searchQuery.toLowerCase();
      filtered = filtered.filter(
        (resource) =>
          resource.title.toLowerCase().includes(query) ||
          resource.description.toLowerCase().includes(query)
      );
    }

    this.filteredResources = filtered;
  }
}
