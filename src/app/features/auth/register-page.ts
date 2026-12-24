import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, map, of, switchMap } from 'rxjs';

import { apiErrorMessage } from '../../core/http/api-error';
import { Category, ProviderType, Town } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { CategoryService } from '../../core/services/category.service';
import { LocationService } from '../../core/services/location.service';
import { ProviderService } from '../../core/services/provider.service';
import { AuthAside } from './auth-aside';

/** Same rules as the API: 8+ characters with at least one letter and one digit. */
const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/;
const PHONE_PATTERN = /^\+?[0-9 -]{7,20}$/;

type Role = 'customer' | 'provider';

/**
 * S-03 Register. Providers also give their business name, type, categories and base town,
 * so their profile is created right away (they set prices on the next screen).
 */
@Component({
  selector: 'app-register-page',
  imports: [ReactiveFormsModule, RouterLink, AuthAside],
  templateUrl: './register-page.html',
})
export class RegisterPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly providers = inject(ProviderService);
  private readonly router = inject(Router);

  /** ?role=provider preselects the provider account type. */
  readonly role = input<string>();

  protected readonly categories = signal<Category[]>([]);
  protected readonly towns = signal<Town[]>([]);
  protected readonly selectedCategories = signal<number[]>([]);
  protected readonly categoriesOpen = signal(false);
  protected readonly categorySummary = computed(() => {
    const names = this.categories()
      .filter((c) => this.selectedCategories().includes(c.category_id))
      .map((c) => c.name);
    return names.length ? names.join(', ') : 'Select categories';
  });

  protected readonly form = inject(FormBuilder).nonNullable.group({
    role: ['customer' as Role],
    full_name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, Validators.pattern(PHONE_PATTERN)]],
    password: ['', [Validators.required, Validators.pattern(PASSWORD_PATTERN)]],
    business_name: [''],
    provider_type: ['individual' as ProviderType],
    town_id: [0],
  });
  protected readonly loading = signal(false);
  protected readonly error = signal('');

  constructor() {
    inject(CategoryService).list().subscribe((list) => this.categories.set(list));
    inject(LocationService).towns().subscribe((list) => this.towns.set(list));
  }

  ngOnInit(): void {
    if (this.role() === 'provider') {
      this.setRole('provider');
    }
  }

  protected get isProvider(): boolean {
    return this.form.controls.role.value === 'provider';
  }

  protected setRole(role: Role): void {
    this.form.controls.role.setValue(role);
    const business = this.form.controls.business_name;
    const town = this.form.controls.town_id;
    if (role === 'provider') {
      business.setValidators([Validators.required, Validators.minLength(2), Validators.maxLength(150)]);
      town.setValidators(Validators.min(1));
    } else {
      business.clearValidators();
      town.clearValidators();
    }
    business.updateValueAndValidity();
    town.updateValueAndValidity();
  }

  protected toggleCategory(id: number): void {
    this.selectedCategories.update((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.error.set('');
    const v = this.form.getRawValue();

    this.auth
      .register({ full_name: v.full_name, email: v.email, phone: v.phone, password: v.password, role: v.role })
      .pipe(
        switchMap(() => this.auth.login({ email: v.email, password: v.password })),
        switchMap((res) => {
          if (res.user.role !== 'provider') {
            return of(this.auth.homeFor(res.user.role));
          }
          // Create the business profile and the chosen services (prices are set on the next screen).
          return this.providers
            .saveMyProfile({
              business_name: v.business_name.trim(),
              provider_type: v.provider_type,
              supports_home_visit: true,
              supports_shop_visit: false,
              town_id: v.town_id,
            })
            .pipe(
              switchMap(() => {
                const ids = this.selectedCategories();
                return ids.length
                  ? forkJoin(ids.map((id) => this.providers.addService({ category_id: id, price_min: 0, price_max: 0 })))
                  : of([]);
              }),
              map((added) => (added.length ? '/provider/services?setup=1' : '/provider/profile')),
              // The account exists already; finish the profile on the profile page.
              catchError(() => of('/provider/profile')),
            );
        }),
      )
      .subscribe({
        next: (target) => void this.router.navigateByUrl(target),
        error: (err) => {
          this.error.set(apiErrorMessage(err));
          this.loading.set(false);
        },
      });
  }
}
