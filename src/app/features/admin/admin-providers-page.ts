import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { apiErrorMessage } from '../../core/http/api-error';
import { Page, ServiceProvider } from '../../core/models';
import { AdminService } from '../../core/services/admin.service';
import { LabelPipe } from '../../shared/label.pipe';
import { Pager } from '../../shared/pager';

const PAGE_SIZE = 20;

@Component({
  selector: 'app-admin-providers-page',
  imports: [RouterLink, DatePipe, LabelPipe, Pager],
  template: `
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="page-title">Provider verification</h1>
      <select class="input w-auto" aria-label="Filter" (change)="setFilter($any($event.target).value)">
        <option value="pending">Awaiting verification</option>
        <option value="verified">Verified</option>
        <option value="all">All providers</option>
      </select>
    </div>
    @if (error()) {
      <p class="alert-error mt-4">{{ error() }}</p>
    }
    @if (page(); as p) {
      <div class="card mt-6 overflow-x-auto p-0">
        <table class="table">
          <thead>
            <tr><th>Business</th><th>Type</th><th>Town</th><th>Services</th><th>Joined</th><th class="text-right">Status</th></tr>
          </thead>
          <tbody>
            @for (provider of p.items; track provider.provider_id) {
              <tr>
                <td>
                  <a [routerLink]="['/providers', provider.provider_id]" class="font-medium text-brand-600 hover:underline">{{ provider.business_name }}</a>
                  @if (provider.address) { <div class="text-xs text-slate-500">{{ provider.address }}</div> }
                </td>
                <td>{{ provider.provider_type | label }}</td>
                <td>{{ provider.town?.name ?? '—' }}</td>
                <td>{{ provider.services.length }}</td>
                <td>{{ provider.created_at | date: 'mediumDate' }}</td>
                <td class="text-right whitespace-nowrap">
                  @if (provider.is_verified) {
                    <span class="mr-2 text-xs font-medium text-emerald-700">✓ Verified</span>
                    <button type="button" class="btn btn-secondary btn-sm" (click)="setVerified(provider, false)">Revoke</button>
                  } @else {
                    <button type="button" class="btn btn-success btn-sm" (click)="setVerified(provider, true)">Verify</button>
                  }
                </td>
              </tr>
            } @empty {
              <tr><td colspan="6" class="py-6 text-center text-slate-500">No providers here.</td></tr>
            }
          </tbody>
        </table>
      </div>
      <app-pager [total]="p.total" [limit]="p.limit" [offset]="offset()" (offsetChange)="load($event)" />
    }
  `,
})
export class AdminProvidersPage {
  private readonly admin = inject(AdminService);
  protected readonly page = signal<Page<ServiceProvider> | null>(null);
  protected readonly offset = signal(0);
  protected readonly verified = signal<boolean | undefined>(false);
  protected readonly error = signal('');

  constructor() {
    this.load();
  }

  protected setFilter(value: string): void {
    this.verified.set(value === 'all' ? undefined : value === 'verified');
    this.load();
  }

  protected load(offset = 0): void {
    this.offset.set(offset);
    this.admin.providers({ is_verified: this.verified(), limit: PAGE_SIZE, offset }).subscribe({
      next: (page) => this.page.set(page),
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }

  protected setVerified(provider: ServiceProvider, isVerified: boolean): void {
    this.admin.setProviderVerified(provider.provider_id, isVerified).subscribe({
      next: () => this.load(this.offset()),
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }
}
