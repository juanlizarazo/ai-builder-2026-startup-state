import { Component, AfterViewInit, OnDestroy, OnInit, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import { FormsModule } from '@angular/forms';
import mapboxgl from 'mapbox-gl';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { CompanyService, ICompanyRecord } from '../companies/services/company.service';
import { MAPBOX_ACCESS_TOKEN, UTAH_CENTER, UTAH_DEFAULT_ZOOM, COMPANY_SECTOR_OPTIONS, COMPANY_STAGE_OPTIONS } from '../companies/company.constants';

@Component({
  selector: 'ss-map',
  standalone: true,
  imports: [
    FormsModule,
    RouterModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './map.component.html',
  styleUrl: './map.component.scss'
})
export class MapComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly _companyService = inject(CompanyService);

  public companies: ICompanyRecord[] = [];
  public isLoading = true;
  public isFilterPanelOpen = false;
  public selectedSectors = new Set<string>();
  public selectedStages = new Set<string>();
  public filterHiringOnly = false;
  public selectedCompany: ICompanyRecord | null = null;

  public readonly sectorOptions = COMPANY_SECTOR_OPTIONS;
  public readonly stageOptions = COMPANY_STAGE_OPTIONS;

  private _map: mapboxgl.Map | null = null;
  private _companiesSub?: Subscription;
  private _mapLoaded = false;
  private _companiesReady = false;
  private _sourceAdded = false;

  public get filteredCompanies(): ICompanyRecord[] {
    let results = this.companies;

    if (this.selectedSectors.size > 0) {
      results = results.filter((c) => c.sector && this.selectedSectors.has(c.sector.trim()));
    }

    if (this.selectedStages.size > 0) {
      results = results.filter((c) => c.stage && this.selectedStages.has(c.stage.trim()));
    }

    if (this.filterHiringOnly) {
      results = results.filter((c) => c.isHiring);
    }

    return results;
  }

  public get hasActiveFilters(): boolean {
    return this.selectedSectors.size > 0 || this.selectedStages.size > 0 || this.filterHiringOnly;
  }

  public get mappedCount(): number {
    return this.filteredCompanies.filter((c) => c.lat != null && c.lng != null).length;
  }

  public ngOnInit(): void {
    this._companiesSub = this._companyService.listCompanies().subscribe((companies) => {
      this.companies = companies;
      this.isLoading = false;
      this._companiesReady = true;

      if (this._mapLoaded && !this._sourceAdded) {
        this._addCompanyMarkers();
      }
    });
  }

  public ngAfterViewInit(): void {
    mapboxgl.accessToken = MAPBOX_ACCESS_TOKEN;

    this._map = new mapboxgl.Map({
      container: 'map-container',
      style: 'mapbox://styles/mapbox/dark-v11',
      center: UTAH_CENTER,
      zoom: UTAH_DEFAULT_ZOOM
    });

    this._map.addControl(new mapboxgl.NavigationControl(), 'top-right');

    this._map.on('load', () => {
      this._mapLoaded = true;

      if (this._companiesReady && !this._sourceAdded) {
        this._addCompanyMarkers();
      }
    });
  }

  public ngOnDestroy(): void {
    this._companiesSub?.unsubscribe();
    this._map?.remove();
  }

  public toggleSector(sector: string): void {
    if (this.selectedSectors.has(sector)) {
      this.selectedSectors.delete(sector);
    } else {
      this.selectedSectors.add(sector);
    }

    this._updateMapData();
  }

  public toggleStage(stage: string): void {
    if (this.selectedStages.has(stage)) {
      this.selectedStages.delete(stage);
    } else {
      this.selectedStages.add(stage);
    }

    this._updateMapData();
  }

  public toggleHiring(): void {
    this.filterHiringOnly = !this.filterHiringOnly;
    this._updateMapData();
  }

  public clearFilters(): void {
    this.selectedSectors.clear();
    this.selectedStages.clear();
    this.filterHiringOnly = false;
    this._updateMapData();
  }

  public closeCompanyPanel(): void {
    this.selectedCompany = null;
  }

  public getStaticMapUrl(company: ICompanyRecord): string | null {
    if (!company.lat || !company.lng) {
      return null;
    }

    const lng = company.lng.toFixed(6);
    const lat = company.lat.toFixed(6);

    return `https://api.mapbox.com/styles/v1/mapbox/satellite-streets-v12/static/pin-l+3b4cca(${lng},${lat})/${lng},${lat},15,0/400x240@2x?access_token=${MAPBOX_ACCESS_TOKEN}`;
  }

  private _buildGeoJSON(): GeoJSON.FeatureCollection {
    const geocoded = this.filteredCompanies.filter((c) => c.lat != null && c.lng != null);

    return {
      type: 'FeatureCollection',
      features: geocoded.map((company) => ({
        type: 'Feature' as const,
        geometry: {
          type: 'Point' as const,
          coordinates: [company.lng!, company.lat!]
        },
        properties: {
          id: company.id,
          name: company.name,
          sector: company.sector ?? '',
          stage: company.stage ?? '',
          city: company.city ?? ''
        }
      }))
    };
  }

  private _addCompanyMarkers(): void {
    if (!this._map || this._sourceAdded) {
      return;
    }

    this._sourceAdded = true;

    this._map.addSource('companies', {
      type: 'geojson',
      data: this._buildGeoJSON(),
      cluster: true,
      clusterMaxZoom: 13,
      clusterRadius: 50
    });

    this._map.addLayer({
      id: 'clusters',
      type: 'circle',
      source: 'companies',
      filter: ['has', 'point_count'],
      paint: {
        'circle-color': '#3B4CCA',
        'circle-radius': ['step', ['get', 'point_count'], 22, 5, 30, 20, 38],
        'circle-opacity': 0.92,
        'circle-stroke-width': 3,
        'circle-stroke-color': 'rgba(59,76,202,0.25)'
      }
    });

    this._map.addLayer({
      id: 'cluster-count',
      type: 'symbol',
      source: 'companies',
      filter: ['has', 'point_count'],
      layout: {
        'text-field': '{point_count_abbreviated}',
        'text-font': ['DIN Offc Pro Medium', 'Arial Unicode MS Bold'],
        'text-size': 13
      },
      paint: { 'text-color': '#ffffff' }
    });

    this._map.addLayer({
      id: 'unclustered-point',
      type: 'circle',
      source: 'companies',
      filter: ['!', ['has', 'point_count']],
      paint: {
        'circle-color': '#3B4CCA',
        'circle-radius': 8,
        'circle-stroke-width': 2.5,
        'circle-stroke-color': '#ffffff',
        'circle-opacity': 0.9
      }
    });

    this._map.on('click', 'clusters', (event) => {
      const features = this._map!.queryRenderedFeatures(event.point, { layers: ['clusters'] });
      const clusterId = features[0].properties!['cluster_id'] as number;
      const source = this._map!.getSource('companies') as mapboxgl.GeoJSONSource;
      const geometry = features[0].geometry as GeoJSON.Point;

      source.getClusterExpansionZoom(clusterId, (err, zoom) => {
        if (err || zoom == null) {
          return;
        }

        this._map!.easeTo({ center: geometry.coordinates as [number, number], zoom });
      });
    });

    this._map.on('click', 'unclustered-point', (event) => {
      const companyId = event.features![0].properties!['id'] as string;

      if (companyId) {
        const company = this.companies.find((c) => c.id === companyId) ?? null;
        this.selectedCompany = company;
      }
    });

    this._map.on('click', (event) => {
      const features = this._map!.queryRenderedFeatures(event.point, { layers: ['unclustered-point', 'clusters'] });

      if (features.length === 0) {
        this.selectedCompany = null;
      }
    });

    this._map.on('mouseenter', 'clusters', () => { this._map!.getCanvas().style.cursor = 'pointer'; });
    this._map.on('mouseleave', 'clusters', () => { this._map!.getCanvas().style.cursor = ''; });
    this._map.on('mouseenter', 'unclustered-point', () => { this._map!.getCanvas().style.cursor = 'pointer'; });
    this._map.on('mouseleave', 'unclustered-point', () => { this._map!.getCanvas().style.cursor = ''; });
  }

  private _updateMapData(): void {
    if (!this._map || !this._sourceAdded) {
      return;
    }

    const source = this._map.getSource('companies') as mapboxgl.GeoJSONSource;
    source.setData(this._buildGeoJSON());
  }
}
