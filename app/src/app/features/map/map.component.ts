import { Component, AfterViewInit, OnDestroy, OnInit, inject } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import mapboxgl from 'mapbox-gl';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { SidePanelComponent } from '@app/shared/components/side-panel/side-panel.component';
import { CompanyService, ICompanyRecord } from '../companies/services/company.service';
import { MAPBOX_ACCESS_TOKEN, UTAH_CENTER, UTAH_DEFAULT_ZOOM } from '../companies/company.constants';

@Component({
  selector: 'ss-map',
  standalone: true,
  imports: [
    RouterModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    SidePanelComponent
  ],
  templateUrl: './map.component.html',
  styleUrl: './map.component.scss'
})
export class MapComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly _router = inject(Router);
  private readonly _companyService = inject(CompanyService);

  public companies: ICompanyRecord[] = [];
  public isLoading = true;
  public isPanelOpen = false;
  public selectedCompany: ICompanyRecord | null = null;

  private _map: mapboxgl.Map | null = null;
  private _companiesSub?: Subscription;
  private _mapLoaded = false;
  private _companiesReady = false;
  private _markersAdded = false;

  public ngOnInit(): void {
    this._companiesSub = this._companyService.listCompanies().subscribe((companies) => {
      this.companies = companies;
      this.isLoading = false;
      this._companiesReady = true;

      if (this._mapLoaded && !this._markersAdded) {
        this._addCompanyMarkers();
      }
    });
  }

  public ngAfterViewInit(): void {
    mapboxgl.accessToken = MAPBOX_ACCESS_TOKEN;

    this._map = new mapboxgl.Map({
      container: 'map-container',
      style: 'mapbox://styles/mapbox/streets-v12',
      center: UTAH_CENTER,
      zoom: UTAH_DEFAULT_ZOOM
    });

    this._map.addControl(new mapboxgl.NavigationControl(), 'top-right');

    this._map.on('load', () => {
      this._mapLoaded = true;

      if (this._companiesReady && !this._markersAdded) {
        this._addCompanyMarkers();
      }
    });
  }

  public ngOnDestroy(): void {
    this._companiesSub?.unsubscribe();
    this._map?.remove();
  }

  public closePanel(): void {
    this.isPanelOpen = false;
    this.selectedCompany = null;
  }

  public viewProfile(): void {
    if (this.selectedCompany) {
      this._router.navigate(['/companies', this.selectedCompany.id]);
    }
  }

  public goBack(): void {
    this._router.navigate(['/']);
  }

  public getStaticMapUrl(company: ICompanyRecord): string | null {
    if (!company.lat || !company.lng) {
      return null;
    }

    const lng = company.lng.toFixed(6);
    const lat = company.lat.toFixed(6);
    const markerColor = '3b4cca';

    return `https://api.mapbox.com/styles/v1/mapbox/satellite-streets-v12/static/pin-l+${markerColor}(${lng},${lat})/${lng},${lat},15,0/400x240@2x?access_token=${MAPBOX_ACCESS_TOKEN}`;
  }

  private _addCompanyMarkers(): void {
    if (!this._map || this._markersAdded) {
      return;
    }

    this._markersAdded = true;

    const geocodedCompanies = this.companies.filter(
      (company) => company.lat != null && company.lng != null
    );

    const geojson: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: geocodedCompanies.map((company) => ({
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
          city: company.city ?? '',
          description: (company.description ?? '').slice(0, 200)
        }
      }))
    };

    this._map.addSource('companies', {
      type: 'geojson',
      data: geojson,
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
        'circle-radius': [
          'step', ['get', 'point_count'],
          22, 5, 30, 20, 38
        ],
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
      paint: {
        'text-color': '#ffffff'
      }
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

        this._map!.easeTo({
          center: geometry.coordinates as [number, number],
          zoom
        });
      });
    });

    this._map.on('click', 'unclustered-point', (event) => {
      const feature = event.features![0];
      const props = feature.properties!;
      const companyId = props['id'] as string;
      const company = this.companies.find((c) => c.id === companyId);

      if (company) {
        this.selectedCompany = company;
        this.isPanelOpen = true;
      }
    });

    this._map.on('mouseenter', 'clusters', () => {
      this._map!.getCanvas().style.cursor = 'pointer';
    });

    this._map.on('mouseleave', 'clusters', () => {
      this._map!.getCanvas().style.cursor = '';
    });

    this._map.on('mouseenter', 'unclustered-point', () => {
      this._map!.getCanvas().style.cursor = 'pointer';
    });

    this._map.on('mouseleave', 'unclustered-point', () => {
      this._map!.getCanvas().style.cursor = '';
    });
  }
}
