import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { apiErrorMessage } from '../../core/http/api-error';
import { Page, ProviderReview, ServiceProvider } from '../../core/models';
import { ProviderService } from '../../core/services/provider.service';
import { Pager } from '../../shared/pager';
import { StarRating } from '../../shared/star-rating';

const PAGE_SIZE = 10;

/** Reviews customers left for the logged-in provider. */
@Component({
  selector: 'app-provider-reviews-page',
  imports: [RouterLink, DatePipe, DecimalPipe, Pager, StarRating],
  template: `
    <div class="px-4 py-6 md:px-8 md:py-8">
      <h1 class="page-title">Reviews</h1>
      @if (error()) {
        <p class="alert-error mt-4">{{ error() }}</p>
      }
      @if (needsProfile()) {
        <p class="alert-info mt-6">
          Set up your business profile first. <a routerLink="/provider/profile" class="font-semibold underline">Set up profile</a>
        </p>
      }
      @if (profile(); as p) {
        <div class="card mt-6 flex items-center gap-4 border-t-2 border-t-brand-600 p-4">
          <div class="text-3xl font-semibold">{{ p.avg_rating | number: '1.1-1' }}</div>
          <div>
            <app-star-rating [value]="p.avg_rating" />
            <p class="text-xs text-neutral-500">{{ p.review_count }} review{{ p.review_count === 1 ? '' : 's' }}</p>
          </div>
        </div>
      }
      @if (page(); as pg) {
        <ul class="mt-4 space-y-3">
          @for (review of pg.items; track review.review_id) {
            <li class="card p-4">
              <div class="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span class="font-semibold">{{ review.customer.full_name }}</span>
                <span class="text-xs text-neutral-400">{{ review.created_at | date: 'mediumDate' }}</span>
              </div>
              <app-star-rating [value]="review.rating" />
              @if (review.comment) {
                <p class="mt-1 text-sm text-neutral-700">{{ review.comment }}</p>
              }
              <a [routerLink]="['/requests', review.request_id]" class="caption mt-2 inline-block hover:text-brand-600">Request #RPL {{ review.request_id }}</a>
            </li>
          } @empty {
            <li class="border border-dashed border-neutral-400 p-5 text-center text-sm text-neutral-500">
              No reviews yet. Customers can rate you after a job is completed.
            </li>
          }
        </ul>
        <app-pager [total]="pg.total" [limit]="pg.limit" [offset]="offset()" (offsetChange)="loadReviews($event)" />
      }
    </div>
  `,
})
export class ProviderReviewsPage {
  private readonly providers = inject(ProviderService);
  protected readonly profile = signal<ServiceProvider | null>(null);
  protected readonly page = signal<Page<ProviderReview> | null>(null);
  protected readonly offset = signal(0);
  protected readonly needsProfile = signal(false);
  protected readonly error = signal('');

  constructor() {
    this.providers.myProfile().subscribe({
      next: (p) => {
        this.profile.set(p);
        this.loadReviews(0);
      },
      error: (err: unknown) => {
        if (err instanceof HttpErrorResponse && err.status === 409) this.needsProfile.set(true);
        else this.error.set(apiErrorMessage(err));
      },
    });
  }

  protected loadReviews(offset: number): void {
    const p = this.profile();
    if (!p) return;
    this.offset.set(offset);
    this.providers.reviews(p.provider_id, { limit: PAGE_SIZE, offset }).subscribe({
      next: (page) => this.page.set(page),
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }
}
