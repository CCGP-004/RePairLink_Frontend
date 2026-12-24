import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { forkJoin, merge } from 'rxjs';

import { apiErrorMessage } from '../../core/http/api-error';
import { ServiceProvider, ServiceRequest } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { ProviderService } from '../../core/services/provider.service';
import { RealtimeService } from '../../core/services/realtime.service';
import { RequestService } from '../../core/services/request.service';
import { RequestCard } from '../../shared/request-card';

/** P-01 Provider dashboard: visibility, job counts, newest request and incoming requests. */
@Component({
  selector: 'app-provider-dashboard-page',
  imports: [RouterLink, RequestCard],
  template: `
    <div class="px-4 py-6 md:px-8 md:py-8">
      <h1 class="page-title">{{ greeting() }}, {{ firstName() }}</h1>
      <p class="mt-1 text-sm text-neutral-500">Here's what's happening with your business.</p>

      @if (error()) {
        <p class="alert-error mt-4">{{ error() }}</p>
      }

      @if (needsProfile()) {
        <div class="alert-info mt-6 flex flex-wrap items-center justify-between gap-3">
          <span>Set up your business profile so customers can find you.</span>
          <a routerLink="/provider/profile" class="btn btn-primary btn-sm">Set up profile</a>
        </div>
      } @else if (profile(); as p) {
        <!-- Visibility bar -->
        <div class="mt-6 flex flex-wrap items-center justify-between gap-2 border border-neutral-300 bg-neutral-100 px-4 py-3 text-sm">
          <span class="flex items-center gap-3">
            <span class="switch pointer-events-none" [class.switch-on]="p.is_verified" aria-hidden="true"></span>
            {{ p.is_verified ? 'Verified – available for new requests' : 'Awaiting admin verification' }}
          </span>
          <span class="text-xs" [class.text-brand-600]="p.is_verified" [class.text-neutral-500]="!p.is_verified">
            {{ p.is_verified ? 'You’re visible to nearby customers' : 'Customers can’t find you until an admin verifies your business' }}
          </span>
        </div>
      }

      <!-- Stat cards -->
      <div class="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        @for (card of cards(); track card.label; let first = $first) {
          <a [routerLink]="card.link" [queryParams]="card.query" class="card p-4 hover:border-neutral-900" [class.border-t-2]="first" [class.border-t-brand-600]="first">
            <div class="text-2xl font-semibold text-neutral-900">{{ card.value }}</div>
            <div class="mt-1 text-xs text-neutral-500">{{ card.label }}</div>
          </a>
        }
      </div>

      <!-- Newest request banner -->
      @if (latest(); as r) {
        <div class="mt-4 flex flex-col gap-3 bg-ink p-4 text-sm text-white sm:flex-row sm:items-center sm:justify-between">
          <span>
            <strong>New request received</strong>
            <span class="ml-2 text-neutral-300">
              {{ r.is_emergency ? 'Emergency · ' : '' }}{{ r.category.name }} · {{ r.customer.full_name }}
            </span>
          </span>
          <a [routerLink]="['/requests', r.request_id]" class="btn btn-primary btn-sm">View request</a>
        </div>
      }

      <div class="mt-8 flex items-center justify-between">
        <h2 class="font-medium text-neutral-900">Incoming requests</h2>
        <a routerLink="/requests" [queryParams]="{ status: 'pending' }" class="text-xs text-brand-600 hover:underline">View all</a>
      </div>
      <div class="mt-3 space-y-3">
        @for (r of pending(); track r.request_id) {
          <app-request-card [request]="r" perspective="provider" />
        } @empty {
          <div class="border border-dashed border-neutral-400 p-5 text-center text-sm text-neutral-500">
            No new requests right now. They appear here the moment a customer sends one.
          </div>
        }
      </div>
    </div>
  `,
})
export class ProviderDashboardPage {
  private readonly providers = inject(ProviderService);
  private readonly requests = inject(RequestService);
  private readonly auth = inject(AuthService);

  protected readonly profile = signal<ServiceProvider | null>(null);
  protected readonly needsProfile = signal(false);
  protected readonly pending = signal<ServiceRequest[]>([]);
  protected readonly counts = signal({ pending: 0, accepted: 0, completed: 0 });
  protected readonly error = signal('');

  protected readonly firstName = computed(() => this.auth.user()?.full_name.split(' ')[0] ?? '');
  protected readonly greeting = computed(() => {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  });
  /** Emergencies first, then the newest. */
  protected readonly latest = computed(
    () => this.pending().find((r) => r.is_emergency) ?? this.pending()[0] ?? null,
  );
  protected readonly cards = computed(() => {
    const c = this.counts();
    const rating = this.profile()?.avg_rating ?? 0;
    return [
      { label: 'New requests', value: pad(c.pending), link: '/requests', query: { status: 'pending' } },
      { label: 'Active jobs', value: pad(c.accepted), link: '/requests', query: { status: 'accepted' } },
      { label: 'Completed', value: pad(c.completed), link: '/requests', query: { status: 'completed' } },
      { label: 'Average rating', value: rating ? rating.toFixed(1) : '–', link: '/provider/reviews', query: {} },
    ];
  });

  constructor() {
    this.load();
    const realtime = inject(RealtimeService);
    merge(realtime.on('notification'), realtime.on('request.status_changed'))
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.load());
  }

  private load(): void {
    this.providers.myProfile().subscribe({
      next: (p) => this.profile.set(p),
      error: (err: unknown) => {
        if (err instanceof HttpErrorResponse && err.status === 409) this.needsProfile.set(true);
        else this.error.set(apiErrorMessage(err));
      },
    });
    forkJoin({
      pending: this.requests.list({ status: 'pending', limit: 5 }),
      accepted: this.requests.list({ status: 'accepted', limit: 1 }),
      completed: this.requests.list({ status: 'completed', limit: 1 }),
    }).subscribe({
      next: (res) => {
        this.pending.set(res.pending.items);
        this.counts.set({ pending: res.pending.total, accepted: res.accepted.total, completed: res.completed.total });
      },
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }
}

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}
