import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { apiErrorMessage } from '../../core/http/api-error';
import {
  Category,
  FulfillmentMode,
  GeoPosition,
  LocationSource,
  ServiceProvider,
  ServiceRequestCreate,
  Town,
} from '../../core/models';
import {
  GeolocationService,
  formatAccuracy,
  isApproximate,
} from '../../core/services/geolocation.service';
import { LocationService } from '../../core/services/location.service';
import { ProviderService } from '../../core/services/provider.service';
import { RequestService } from '../../core/services/request.service';
import { LabelPipe } from '../../shared/label.pipe';

@Component({
  selector: 'app-new-request-page',
  imports: [ReactiveFormsModule, RouterLink, LabelPipe],
  templateUrl: './new-request-page.html',
})
export class NewRequestPage implements OnInit {
  private readonly providers = inject(ProviderService);
  private readonly requests = inject(RequestService);
  private readonly locations = inject(LocationService);
  private readonly geo = inject(GeolocationService);
  private readonly router = inject(Router);

  /** ?providerId= */
  readonly providerId = input<string>();
  /** ?emergency=1 from the search (emergency / roadside breakdown). */
  readonly emergency = input<string>();

  protected readonly provider = signal<ServiceProvider | null>(null);
  protected readonly towns = signal<Town[]>([]);
  protected readonly coords = signal<GeoPosition | null>(null);
  protected readonly approximate = computed(() => isApproximate(this.coords()));
  protected readonly formatAccuracy = formatAccuracy;
  protected readonly locating = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal('');

  /** Only the categories this provider offers. */
  protected readonly categories = computed<Category[]>(
    () => this.provider()?.services.map((s) => s.category) ?? [],
  );
  protected readonly modes = computed<FulfillmentMode[]>(() => {
    const p = this.provider();
    const modes: FulfillmentMode[] = [];
    if (p?.supports_home_visit) modes.push('home_visit');
    if (p?.supports_shop_visit) modes.push('shop_visit');
    return modes;
  });

  protected readonly form = inject(FormBuilder).nonNullable.group({
    category_id: [0, Validators.min(1)],
    fulfillment_mode: ['home_visit' as FulfillmentMode, Validators.required],
    location_source: ['gps' as LocationSource, Validators.required],
    town_id: [0],
    address: ['', Validators.maxLength(255)],
    is_emergency: [false],
    description: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(2000)]],
  });

  ngOnInit(): void {
    if (this.emergency() === '1') this.form.controls.is_emergency.setValue(true);
    const id = Number(this.providerId());
    if (!id) {
      this.error.set('Choose a provider first.');
      return;
    }
    this.providers.get(id).subscribe({
      next: (p) => {
        this.provider.set(p);
        const modes = this.modes();
        if (modes.length) this.form.controls.fulfillment_mode.setValue(modes[0]);
        if (p.services.length === 1) this.form.controls.category_id.setValue(p.services[0].category.category_id);
        if (p.town) this.form.controls.town_id.setValue(p.town.town_id);
      },
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
    this.locations.towns().subscribe((list) => this.towns.set(list));
  }

  protected async locate(): Promise<void> {
    this.locating.set(true);
    this.error.set('');
    try {
      this.coords.set(await this.geo.currentPosition());
    } catch (err) {
      this.error.set(apiErrorMessage(err));
      this.form.controls.location_source.setValue('manual');
    } finally {
      this.locating.set(false);
    }
  }

  protected async submit(): Promise<void> {
    const provider = this.provider();
    if (!provider || this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    if (v.location_source === 'gps' && !this.coords()) {
      await this.locate();
      if (!this.coords()) return;
    }
    if (v.location_source === 'manual' && !v.town_id) {
      this.error.set('Select your town.');
      return;
    }

    const coords = this.coords();
    const data: ServiceRequestCreate = {
      provider_id: provider.provider_id,
      category_id: v.category_id,
      fulfillment_mode: v.fulfillment_mode,
      location_source: v.location_source,
      latitude: v.location_source === 'gps' ? coords?.lat : null,
      longitude: v.location_source === 'gps' ? coords?.lng : null,
      town_id: v.location_source === 'manual' ? v.town_id : null,
      address: v.address.trim() || null,
      is_emergency: v.is_emergency,
      description: v.description.trim(),
    };

    this.saving.set(true);
    this.error.set('');
    this.requests.create(data).subscribe({
      next: (created) => void this.router.navigate(['/requests', created.request_id]),
      error: (err) => {
        this.error.set(apiErrorMessage(err));
        this.saving.set(false);
      },
    });
  }
}
