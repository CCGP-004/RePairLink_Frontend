import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { apiErrorMessage } from '../../core/http/api-error';
import { Category, Town } from '../../core/models';
import { CategoryService } from '../../core/services/category.service';
import { LocationService } from '../../core/services/location.service';

/** Manage service categories and towns (the lists customers pick from). */
@Component({
  selector: 'app-admin-catalog-page',
  imports: [ReactiveFormsModule],
  template: `
    <h1 class="page-title">Categories &amp; towns</h1>
    @if (error()) {
      <p class="alert-error mt-4">{{ error() }}</p>
    }

    <div class="mt-6 grid gap-6 xl:grid-cols-2">
      <section class="card">
        <h2 class="font-semibold text-neutral-900">Service categories</h2>
        <ul class="mt-3 divide-y divide-neutral-100 text-sm">
          @for (category of categories(); track category.category_id) {
            <li class="flex items-start justify-between gap-3 py-2">
              <div>
                <div class="font-medium">{{ category.name }}</div>
                @if (category.description) { <div class="text-xs text-neutral-500">{{ category.description }}</div> }
              </div>
              <button type="button" class="btn btn-secondary btn-sm" (click)="deleteCategory(category)">Delete</button>
            </li>
          }
        </ul>
        <form class="mt-4 space-y-2 border-t border-neutral-100 pt-4" [formGroup]="categoryForm" (ngSubmit)="addCategory()">
          <input class="input" formControlName="name" placeholder="Name, e.g. Carpenter" />
          <input class="input" formControlName="description" placeholder="Description (optional)" />
          <button type="submit" class="btn btn-primary btn-sm" [disabled]="categoryForm.invalid">Add category</button>
        </form>
      </section>

      <section class="card">
        <h2 class="font-semibold text-neutral-900">Towns</h2>
        <div class="mt-3 max-h-96 overflow-y-auto">
          <table class="table">
            <thead><tr><th>Name</th><th>Latitude</th><th>Longitude</th><th></th></tr></thead>
            <tbody>
              @for (town of towns(); track town.town_id) {
                <tr>
                  <td class="font-medium">{{ town.name }}</td>
                  <td>{{ town.latitude }}</td>
                  <td>{{ town.longitude }}</td>
                  <td class="text-right"><button type="button" class="btn btn-secondary btn-sm" (click)="deleteTown(town)">Delete</button></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <form class="mt-4 grid gap-2 border-t border-neutral-100 pt-4 sm:grid-cols-4" [formGroup]="townForm" (ngSubmit)="addTown()">
          <input class="input sm:col-span-2" formControlName="name" placeholder="Town name" />
          <input class="input" type="number" step="any" formControlName="latitude" placeholder="Latitude" />
          <input class="input" type="number" step="any" formControlName="longitude" placeholder="Longitude" />
          <button type="submit" class="btn btn-primary btn-sm sm:col-span-4 sm:w-fit" [disabled]="townForm.invalid">Add town</button>
        </form>
      </section>
    </div>
  `,
})
export class AdminCatalogPage {
  private readonly categoryApi = inject(CategoryService);
  private readonly locationApi = inject(LocationService);
  private readonly fb = inject(FormBuilder);

  protected readonly categories = signal<Category[]>([]);
  protected readonly towns = signal<Town[]>([]);
  protected readonly error = signal('');

  protected readonly categoryForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    description: ['', Validators.maxLength(500)],
  });
  protected readonly townForm = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    latitude: [null as number | null, [Validators.required, Validators.min(-90), Validators.max(90)]],
    longitude: [null as number | null, [Validators.required, Validators.min(-180), Validators.max(180)]],
  });

  constructor() {
    this.loadCategories();
    this.loadTowns();
  }

  private loadCategories(): void {
    this.categoryApi.list().subscribe({
      next: (list) => this.categories.set(list),
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }

  private loadTowns(): void {
    this.locationApi.towns().subscribe({
      next: (list) => this.towns.set(list),
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }

  protected addCategory(): void {
    const v = this.categoryForm.getRawValue();
    this.categoryApi.create({ name: v.name.trim(), description: v.description.trim() || null }).subscribe({
      next: () => {
        this.categoryForm.reset();
        this.loadCategories();
      },
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }

  protected deleteCategory(category: Category): void {
    if (!confirm(`Delete the category "${category.name}"?`)) return;
    this.categoryApi.delete(category.category_id).subscribe({
      next: () => this.loadCategories(),
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }

  protected addTown(): void {
    const v = this.townForm.getRawValue();
    this.locationApi.create({ name: v.name!.trim(), latitude: v.latitude!, longitude: v.longitude! }).subscribe({
      next: () => {
        this.townForm.reset();
        this.loadTowns();
      },
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }

  protected deleteTown(town: Town): void {
    if (!confirm(`Delete the town "${town.name}"?`)) return;
    this.locationApi.delete(town.town_id).subscribe({
      next: () => this.loadTowns(),
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }
}
