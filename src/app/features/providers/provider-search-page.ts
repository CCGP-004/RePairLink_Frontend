import { DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { apiErrorMessage } from '../../core/http/api-error';
import {
  Category,
  Coordinates,
  FulfillmentMode,
  Page,
  ProviderSearchQuery,
  ProviderSearchResult,
  Town,
} from '../../core/models';
import { CategoryService } from '../../core/services/category.service';
import { GeolocationService } from '../../core/services/geolocation.service';
import { LocationService } from '../../core/services/location.service';
import { ProviderService } from '../../core/services/provider.service';
import { LabelPipe } from '../../shared/label.pipe';
import { Pager } from '../../shared/pager';
import { StarRating } from '../../shared/star-rating';

type LocationMode = 'gps' | 'town';
const PAGE_SIZE = 12;

@Component({
  selector: 'app-provider-search-page',
  imports: [RouterLink, DecimalPipe, LabelPipe, Pager, StarRating],
  templateUrl: './provider-search-page.html',
})
export class ProviderSearchPage implements OnInit {
  private readonly providers = inject(ProviderService);
  private readonly locations = inject(LocationService);
  private readonly geo = inject(GeolocationService);
  private readonly router = inject(Router);

  // Query params (?category_id=&town_id=&fulfillment_mode=) arrive as inputs.
  readonly category_id = input<string>();
  readonly town_id = input<string>();
  readonly fulfillment_mode = input<string>();

  protected readonly categories = signal<Category[]>([]);
  protected readonly towns = signal<Town[]>([]);

  protected readonly locationMode = signal<LocationMode>('gps');
  protected readonly coords = signal<Coordinates | null>(null);
  protected readonly nearTown = signal<string>('');
  protected readonly townId = signal<number | null>(null);
  protected readonly categoryId = signal<number | null>(null);
  protected readonly mode = signal<FulfillmentMode | null>(null);
  protected readonly radiusKm = signal(15);
  protected readonly radiusOptions = [5, 10, 15, 25, 50, 100];

  protected readonly result = signal<Page<ProviderSearchResult> | null>(null);
  protected readonly offset = signal(0);
  protected readonly loading = signal(false);
  protected readonly locating = signal(false);
  protected readonly error = signal('');

  constructor() {
    inject(CategoryService).list().subscribe((list) => this.categories.set(list));
    this.locations.towns().subscribe((list) => this.towns.set(list));
  }

  ngOnInit(): void {
    this.categoryId.set(toId(this.category_id()));
    const mode = this.fulfillment_mode();
    this.mode.set(mode === 'home_visit' || mode === 'shop_visit' ? mode : null);
    const townId = toId(this.town_id());
    if (townId) {
      this.locationMode.set('town');
      this.townId.set(townId);
      this.search();
    } else {
      void this.useMyLocation();
    }
  }

  protected async useMyLocation(): Promise<void> {
    this.locationMode.set('gps');
    this.locating.set(true);
    this.error.set('');
    try {
      const coords = await this.geo.currentPosition();
      this.coords.set(coords);
      this.locations.nearest(coords.lat, coords.lng).subscribe({
        next: (res) => this.nearTown.set(res.town.name),
        error: () => this.nearTown.set(''),
      });
      this.search();
    } catch (err) {
      this.error.set(apiErrorMessage(err));
      this.locationMode.set('town');
    } finally {
      this.locating.set(false);
    }
  }

  protected setLocationMode(mode: LocationMode): void {
    if (mode === 'gps') {
      void this.useMyLocation();
    } else {
      this.locationMode.set('town');
      this.search();
    }
  }

  protected onTownChange(value: string): void {
    this.townId.set(toId(value));
    this.search();
  }

  protected onCategoryChange(value: string): void {
    this.categoryId.set(toId(value));
    this.search();
  }

  protected onModeChange(value: string): void {
    this.mode.set(value === 'home_visit' || value === 'shop_visit' ? value : null);
    this.search();
  }

  protected onRadiusChange(value: string): void {
    this.radiusKm.set(Number(value));
    this.search();
  }

  protected goToPage(offset: number): void {
    this.search(offset);
  }

  protected priceRange(provider: ProviderSearchResult): { min: number; max: number } | null {
    const services = this.categoryId()
      ? provider.services.filter((s) => s.category.category_id === this.categoryId())
      : provider.services;
    if (!services.length) {
      return null;
    }
    return {
      min: Math.min(...services.map((s) => s.price_min)),
      max: Math.max(...services.map((s) => s.price_max)),
    };
  }

  protected search(offset = 0): void {
    const query: ProviderSearchQuery = {
      category_id: this.categoryId() ?? undefined,
      fulfillment_mode: this.mode() ?? undefined,
      radius_km: this.radiusKm(),
      limit: PAGE_SIZE,
      offset,
    };
    if (this.locationMode() === 'town') {
      if (!this.townId()) {
        this.result.set(null);
        return;
      }
      query.town_id = this.townId()!;
    } else {
      const coords = this.coords();
      if (!coords) {
        return;
      }
      query.lat = coords.lat;
      query.lng = coords.lng;
    }

    this.syncUrl();
    this.offset.set(offset);
    this.loading.set(true);
    this.error.set('');
    this.providers.search(query).subscribe({
      next: (page) => {
        this.result.set(page);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(apiErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  /** Keep filters in the URL so the search can be shared or reloaded. Coordinates are not stored. */
  private syncUrl(): void {
    void this.router.navigate([], {
      queryParams: {
        category_id: this.categoryId(),
        fulfillment_mode: this.mode(),
        town_id: this.locationMode() === 'town' ? this.townId() : null,
      },
      replaceUrl: true,
    });
  }
}

function toId(value: string | null | undefined): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}
