import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';

import { apiErrorMessage } from '../../core/http/api-error';
import { Category, Coordinates, FulfillmentMode, GeoPosition, Town } from '../../core/models';
import { CategoryService } from '../../core/services/category.service';
import {
  GeolocationService,
  formatAccuracy,
  isApproximate,
} from '../../core/services/geolocation.service';
import { LocationService } from '../../core/services/location.service';
import { MapPreview } from '../../shared/map-preview';

/** C-01 Home / Search: what needs fixing, where, and home or shop visit. Results open in C-02. */
@Component({
  selector: 'app-search-page',
  imports: [MapPreview],
  templateUrl: './search-page.html',
})
export class SearchPage implements OnInit {
  private readonly geo = inject(GeolocationService);
  private readonly locations = inject(LocationService);
  private readonly router = inject(Router);

  /** ?category_id= from the landing page service cards. */
  readonly category_id = input<string>();

  protected readonly categories = signal<Category[]>([]);
  protected readonly towns = signal<Town[]>([]);

  protected readonly categoryId = signal<number | null>(null);
  protected readonly useGps = signal(true);
  protected readonly coords = signal<GeoPosition | null>(null);
  /** The browser could only guess (IP-based), so the position may be far off. */
  protected readonly approximate = computed(() => isApproximate(this.coords()));
  protected readonly accuracyText = computed(() => {
    const coords = this.coords();
    return coords ? formatAccuracy(coords.accuracy) : '';
  });
  protected readonly nearTown = signal('');
  protected readonly locating = signal(false);
  protected readonly townId = signal<number | null>(null);
  protected readonly emergency = signal(false);
  protected readonly mode = signal<FulfillmentMode | null>('home_visit');
  protected readonly error = signal('');

  /** Where the map is centred: GPS position, or the chosen town. */
  protected readonly center = computed<Coordinates | null>(() => {
    if (this.useGps()) return this.coords();
    const town = this.towns().find((t) => t.town_id === this.townId());
    return town ? { lat: town.latitude, lng: town.longitude } : null;
  });

  constructor() {
    inject(CategoryService).list().subscribe((list) => this.categories.set(list));
    this.locations.towns().subscribe((list) => this.towns.set(list));
  }

  ngOnInit(): void {
    const id = Number(this.category_id());
    if (id > 0) this.categoryId.set(id);
    void this.locate(true); // quiet: a denied prompt on page load is not an error
  }

  protected selectCategory(id: number): void {
    this.categoryId.set(this.categoryId() === id ? null : id);
  }

  protected toggleGps(): void {
    if (this.useGps()) {
      this.useGps.set(false);
    } else {
      void this.locate();
    }
  }

  protected onTownChange(value: string): void {
    const id = Number(value);
    this.townId.set(id > 0 ? id : null);
    if (id > 0) this.useGps.set(false); // a picked town overrides GPS
  }

  protected setMode(mode: FulfillmentMode): void {
    this.mode.set(this.mode() === mode ? null : mode);
  }

  protected search(): void {
    const coords = this.coords();
    if (this.useGps() && !coords) {
      this.error.set('We don’t have your location yet. Allow location access, or select a town.');
      return;
    }
    if (!this.useGps() && !this.townId()) {
      this.error.set('Select a town, or turn on live GPS location.');
      return;
    }
    void this.router.navigate(['/providers'], {
      queryParams: {
        category_id: this.categoryId(),
        fulfillment_mode: this.mode(),
        emergency: this.emergency() ? 1 : null,
        town_id: this.useGps() ? null : this.townId(),
        lat: this.useGps() ? coords!.lat.toFixed(5) : null,
        lng: this.useGps() ? coords!.lng.toFixed(5) : null,
      },
    });
  }

  private async locate(quiet = false): Promise<void> {
    this.locating.set(true);
    this.error.set('');
    try {
      const coords = await this.geo.currentPosition();
      this.coords.set(coords);
      this.useGps.set(true);
      this.locations.nearest(coords.lat, coords.lng).subscribe({
        next: (res) => this.nearTown.set(res.town.name),
        error: () => this.nearTown.set(''),
      });
    } catch (err) {
      this.useGps.set(false);
      if (!quiet) this.error.set(apiErrorMessage(err));
    } finally {
      this.locating.set(false);
    }
  }
}
