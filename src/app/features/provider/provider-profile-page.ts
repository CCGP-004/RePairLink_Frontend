import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { apiErrorMessage } from '../../core/http/api-error';
import { ProviderProfileInput, ProviderType, ServiceProvider, Town } from '../../core/models';
import {
  GeolocationService,
  formatAccuracy,
  isApproximate,
} from '../../core/services/geolocation.service';
import { LocationService } from '../../core/services/location.service';
import { ProviderService } from '../../core/services/provider.service';

/** Create or edit the provider's business profile (PUT /providers/me). */
@Component({
  selector: 'app-provider-profile-page',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './provider-profile-page.html',
})
export class ProviderProfilePage {
  private readonly providers = inject(ProviderService);
  private readonly geo = inject(GeolocationService);

  protected readonly profile = signal<ServiceProvider | null>(null);
  protected readonly isNew = signal(false);
  protected readonly towns = signal<Town[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly locating = signal(false);
  protected readonly error = signal('');
  protected readonly saved = signal(false);

  protected readonly form = inject(FormBuilder).group({
    business_name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]],
    provider_type: ['individual' as ProviderType],
    description: ['', Validators.maxLength(2000)],
    address: ['', Validators.maxLength(255)],
    supports_home_visit: [true],
    supports_shop_visit: [false],
    town_id: [null as number | null],
    latitude: [null as number | null],
    longitude: [null as number | null],
  });

  constructor() {
    inject(LocationService).towns().subscribe((list) => this.towns.set(list));
    this.providers.myProfile().subscribe({
      next: (p) => {
        this.profile.set(p);
        this.form.patchValue({
          business_name: p.business_name,
          provider_type: p.provider_type,
          description: p.description ?? '',
          address: p.address ?? '',
          supports_home_visit: p.supports_home_visit,
          supports_shop_visit: p.supports_shop_visit,
          town_id: p.town?.town_id ?? null,
          latitude: p.latitude,
          longitude: p.longitude,
        });
        this.loading.set(false);
      },
      error: (err: unknown) => {
        // 409 = no profile yet: show an empty form.
        if (err instanceof HttpErrorResponse && err.status === 409) {
          this.isNew.set(true);
        } else {
          this.error.set(apiErrorMessage(err));
        }
        this.loading.set(false);
      },
    });
  }

  protected async useMyLocation(): Promise<void> {
    this.locating.set(true);
    this.error.set('');
    try {
      const position = await this.geo.currentPosition();
      if (isApproximate(position)) {
        this.error.set(
          `Your browser could only estimate this location (${formatAccuracy(position.accuracy)}), ` +
            'which is too rough for a shop location. Select your town instead, or try again on a phone.',
        );
        return;
      }
      this.form.patchValue({ latitude: position.lat, longitude: position.lng });
    } catch (err) {
      this.error.set(apiErrorMessage(err));
    } finally {
      this.locating.set(false);
    }
  }

  protected clearLocation(): void {
    this.form.patchValue({ latitude: null, longitude: null });
  }

  protected save(): void {
    const v = this.form.getRawValue();
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (!v.supports_home_visit && !v.supports_shop_visit) {
      this.error.set('Choose at least one: home visits or shop visits.');
      return;
    }
    if (v.latitude == null && !v.town_id) {
      this.error.set('Select your town, or use your current location.');
      return;
    }
    const data: ProviderProfileInput = {
      business_name: v.business_name!.trim(),
      provider_type: v.provider_type!,
      description: v.description?.trim() || null,
      address: v.address?.trim() || null,
      supports_home_visit: !!v.supports_home_visit,
      supports_shop_visit: !!v.supports_shop_visit,
      town_id: v.town_id || null,
      latitude: v.latitude,
      longitude: v.longitude,
    };
    this.saving.set(true);
    this.error.set('');
    this.saved.set(false);
    this.providers.saveMyProfile(data).subscribe({
      next: (p) => {
        this.profile.set(p);
        this.isNew.set(false);
        this.saved.set(true);
        this.saving.set(false);
      },
      error: (err) => {
        this.error.set(apiErrorMessage(err));
        this.saving.set(false);
      },
    });
  }
}
