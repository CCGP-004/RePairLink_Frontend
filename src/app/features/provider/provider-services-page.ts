import { HttpErrorResponse } from '@angular/common/http';
import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { apiErrorMessage } from '../../core/http/api-error';
import { Category, ProviderServiceItem } from '../../core/models';
import { CategoryService } from '../../core/services/category.service';
import { ProviderService } from '../../core/services/provider.service';

/** Services the provider offers, each with a price range. */
@Component({
  selector: 'app-provider-services-page',
  imports: [ReactiveFormsModule, RouterLink, DecimalPipe],
  templateUrl: './provider-services-page.html',
})
export class ProviderServicesPage {
  private readonly providers = inject(ProviderService);
  private readonly fb = inject(FormBuilder).nonNullable;

  /** `?setup=1` after provider sign-up: prompt for prices. */
  readonly setup = input<string>();

  protected readonly services = signal<ProviderServiceItem[]>([]);
  protected readonly categories = signal<Category[]>([]);
  protected readonly needsProfile = signal(false);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly editingId = signal<number | null>(null);

  /** Categories not offered yet. */
  protected readonly available = computed(() => {
    const used = new Set(this.services().map((s) => s.category.category_id));
    return this.categories().filter((c) => !used.has(c.category_id));
  });

  protected readonly addForm = this.fb.group({
    category_id: [0, Validators.min(1)],
    price_min: [0, [Validators.required, Validators.min(0)]],
    price_max: [0, [Validators.required, Validators.min(0)]],
  });
  protected readonly editForm = this.fb.group({
    price_min: [0, [Validators.required, Validators.min(0)]],
    price_max: [0, [Validators.required, Validators.min(0)]],
  });

  constructor() {
    inject(CategoryService).list().subscribe((list) => this.categories.set(list));
    this.load();
  }

  private load(): void {
    this.providers.myProfile().subscribe({
      next: (p) => {
        this.services.set(p.services);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        if (err instanceof HttpErrorResponse && err.status === 409) {
          this.needsProfile.set(true);
        } else {
          this.error.set(apiErrorMessage(err));
        }
        this.loading.set(false);
      },
    });
  }

  protected add(): void {
    const v = this.addForm.getRawValue();
    if (this.addForm.invalid || v.price_max < v.price_min) {
      this.addForm.markAllAsTouched();
      this.error.set(v.price_max < v.price_min ? 'The maximum price must be at least the minimum price.' : '');
      return;
    }
    this.error.set('');
    this.providers.addService(v).subscribe({
      next: (service) => {
        this.services.update((list) => [...list, service]);
        this.addForm.reset();
      },
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }

  protected startEdit(service: ProviderServiceItem): void {
    this.editingId.set(service.provider_service_id);
    this.editForm.setValue({ price_min: service.price_min, price_max: service.price_max });
  }

  protected saveEdit(service: ProviderServiceItem): void {
    const v = this.editForm.getRawValue();
    if (this.editForm.invalid || v.price_max < v.price_min) {
      this.error.set('The maximum price must be at least the minimum price.');
      return;
    }
    this.error.set('');
    this.providers.updateService(service.provider_service_id, v).subscribe({
      next: (updated) => {
        this.services.update((list) =>
          list.map((s) => (s.provider_service_id === updated.provider_service_id ? updated : s)),
        );
        this.editingId.set(null);
      },
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }

  protected remove(service: ProviderServiceItem): void {
    if (!confirm(`Remove ${service.category.name} from your services?`)) {
      return;
    }
    this.providers.deleteService(service.provider_service_id).subscribe({
      next: () =>
        this.services.update((list) => list.filter((s) => s.provider_service_id !== service.provider_service_id)),
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }
}
