import { DecimalPipe } from '@angular/common';
import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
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
import { LocationService } from '../../core/services/location.service';
import { ProviderService } from '../../core/services/provider.service';
import { MapPreview } from '../../shared/map-preview';
import { Pager } from '../../shared/pager';
import { StarRating } from '../../shared/star-rating';

const PAGE_SIZE = 20;

/**
 * C-02 Provider list. Location comes from C-01 (/search) through the URL:
 * ?town_id= (manual town) or ?lat=&lng= (live GPS), plus category, visit type and emergency.
 * Category, visit type and distance are filtered by the API; rating and price are filtered
 * here, on the loaded page.
 */
@Component({
  selector: 'app-provider-search-page',
  imports: [RouterLink, DecimalPipe, MapPreview, Pager, StarRating],
  templateUrl: './provider-search-page.html',
})
export class ProviderSearchPage implements OnInit {
  private readonly providers = inject(ProviderService);
  private readonly locations = inject(LocationService);
  private readonly router = inject(Router);

  // Query params arrive as inputs.
  readonly category_id = input<string>();
  readonly town_id = input<string>();
  readonly fulfillment_mode = input<string>();
  readonly lat = input<string>();
  readonly lng = input<string>();
  readonly emergency = input<string>();

  protected readonly categories = signal<Category[]>([]);
  protected readonly towns = signal<Town[]>([]);

  protected readonly townId = signal<number | null>(null);
  protected readonly coords = signal<Coordinates | null>(null);
  protected readonly nearTown = signal('');
  protected readonly categoryId = signal<number | null>(null);
  protected readonly mode = signal<FulfillmentMode | null>(null);
  protected readonly radiusKm = signal(15);
  protected readonly minRating = signal(0);
  protected readonly maxPrice = signal(0);
  protected readonly isEmergency = signal(false);
  protected readonly showMap = signal(true);

  protected readonly radiusOptions = [5, 10, 15, 25, 50, 100];
  protected readonly ratingOptions = [4.5, 4, 3];
  protected readonly priceOptions = [2000, 5000, 10000];

  protected readonly result = signal<Page<ProviderSearchResult> | null>(null);
  protected readonly offset = signal(0);
  protected readonly loading = signal(false);
  protected readonly error = signal('');

  protected readonly categoryName = computed(
    () => this.categories().find((c) => c.category_id === this.categoryId())?.name ?? null,
  );
  protected readonly placeName = computed(() => {
    if (this.townId()) return this.towns().find((t) => t.town_id === this.townId())?.name ?? 'your town';
    return this.nearTown() || 'you';
  });
  protected readonly heading = computed(() => `${plural(this.categoryName())} near ${this.placeName()}`);
  protected readonly center = computed<Coordinates | null>(() => {
    if (this.townId()) {
      const town = this.towns().find((t) => t.town_id === this.townId());
      return town ? { lat: town.latitude, lng: town.longitude } : null;
    }
    return this.coords();
  });

  /** Results after the rating and price filters. */
  protected readonly visible = computed(() => {
    const items = this.result()?.items ?? [];
    return items.filter((p) => {
      if (this.minRating() && p.avg_rating < this.minRating()) return false;
      if (this.maxPrice()) {
        const price = this.priceRange(p);
        if (!price || price.min > this.maxPrice()) return false;
      }
      return true;
    });
  });
  protected readonly hasExtraFilters = computed(
    () => !!(this.minRating() || this.maxPrice() || this.mode() || this.categoryId() || this.radiusKm() !== 15),
  );

  constructor() {
    inject(CategoryService).list().subscribe((list) => this.categories.set(list));
    this.locations.towns().subscribe((list) => this.towns.set(list));
  }

  ngOnInit(): void {
    this.categoryId.set(toId(this.category_id()));
    const mode = this.fulfillment_mode();
    this.mode.set(mode === 'home_visit' || mode === 'shop_visit' ? mode : null);
    this.isEmergency.set(this.emergency() === '1');

    const townId = toId(this.town_id());
    const lat = Number(this.lat());
    const lng = Number(this.lng());
    if (townId) {
      this.townId.set(townId);
    } else if (this.lat() && this.lng() && Number.isFinite(lat) && Number.isFinite(lng)) {
      this.coords.set({ lat, lng });
      this.locations.nearest(lat, lng).subscribe({ next: (r) => this.nearTown.set(r.town.name), error: () => undefined });
    } else {
      // No location yet: ask for it on the search screen (C-01).
      void this.router.navigate(['/search'], { queryParams: { category_id: this.categoryId() }, replaceUrl: true });
      return;
    }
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

  protected clearFilters(): void {
    this.categoryId.set(null);
    this.mode.set(null);
    this.minRating.set(0);
    this.maxPrice.set(0);
    this.radiusKm.set(50);
    this.search();
  }

  /** Price range of the services that match the chosen category (all services if none). */
  protected priceRange(provider: ProviderSearchResult): { min: number; max: number } | null {
    const services = this.categoryId()
      ? provider.services.filter((s) => s.category.category_id === this.categoryId())
      : provider.services;
    const priced = services.filter((s) => s.price_max > 0);
    if (!priced.length) return null;
    return { min: Math.min(...priced.map((s) => s.price_min)), max: Math.max(...priced.map((s) => s.price_max)) };
  }

  protected subtitle(provider: ProviderSearchResult): string {
    const names = provider.services.map((s) => s.category.name);
    const type = provider.provider_type === 'company' ? 'Company' : 'Individual';
    return names.length ? `${type} · ${names.slice(0, 2).join(', ')}${names.length > 2 ? '…' : ''}` : type;
  }

  protected initials(name: string): string {
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('');
  }

  protected search(offset = 0): void {
    const query: ProviderSearchQuery = {
      category_id: this.categoryId() ?? undefined,
      fulfillment_mode: this.mode() ?? undefined,
      radius_km: this.radiusKm(),
      limit: PAGE_SIZE,
      offset,
    };
    const coords = this.coords();
    if (this.townId()) {
      query.town_id = this.townId()!;
    } else if (coords) {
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

  /** Keep the search in the URL so it can be reloaded or shared. */
  private syncUrl(): void {
    const coords = this.coords();
    void this.router.navigate([], {
      queryParams: {
        category_id: this.categoryId(),
        fulfillment_mode: this.mode(),
        town_id: this.townId(),
        lat: !this.townId() && coords ? coords.lat.toFixed(5) : null,
        lng: !this.townId() && coords ? coords.lng.toFixed(5) : null,
        emergency: this.isEmergency() ? 1 : null,
      },
      replaceUrl: true,
    });
  }
}

function toId(value: string | null | undefined): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

/** "Electrician" -> "Electricians", "Appliance Repair" -> "Appliance Repair providers". */
function plural(name: string | null): string {
  if (!name) return 'Providers';
  return /repair$/i.test(name) ? `${name} providers` : `${name}s`;
}
