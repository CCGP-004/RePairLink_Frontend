import { KeyValuePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { apiErrorMessage } from '../../core/http/api-error';
import { AdminStats } from '../../core/models';
import { AdminService } from '../../core/services/admin.service';
import { LabelPipe } from '../../shared/label.pipe';

@Component({
  selector: 'app-admin-dashboard-page',
  imports: [RouterLink, KeyValuePipe, LabelPipe],
  template: `
    <h1 class="page-title">Dashboard</h1>
    @if (error()) {
      <p class="alert-error mt-4">{{ error() }}</p>
    }
    @if (stats(); as s) {
      <div class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <a routerLink="/admin/providers" class="card border-t-2 border-t-brand-600 hover:border-neutral-900">
          <div class="text-sm text-neutral-500">Providers awaiting verification</div>
          <div class="mt-1 text-3xl font-semibold text-neutral-900">{{ s.providers_pending_verification }}</div>
        </a>
        <a routerLink="/admin/reports" class="card hover:border-neutral-900">
          <div class="text-sm text-neutral-500">Open reports</div>
          <div class="mt-1 text-3xl font-semibold text-neutral-900">{{ s.open_reports }}</div>
        </a>
        <a routerLink="/admin/inquiries" class="card hover:border-neutral-900">
          <div class="text-sm text-neutral-500">Open inquiries</div>
          <div class="mt-1 text-3xl font-semibold text-neutral-900">{{ s.open_inquiries }}</div>
        </a>
        <a routerLink="/admin/requests" class="card hover:border-neutral-900">
          <div class="text-sm text-neutral-500">Pending emergency requests</div>
          <div class="mt-1 text-3xl font-semibold text-brand-600">{{ s.emergency_requests_pending }}</div>
        </a>
      </div>

      <div class="mt-6 grid gap-4 md:grid-cols-2">
        <div class="card">
          <h2 class="font-semibold text-neutral-900">Users by role</h2>
          <dl class="mt-3 space-y-2 text-sm">
            @for (entry of s.users_by_role | keyvalue; track entry.key) {
              <div class="flex justify-between"><dt>{{ entry.key | label }}</dt><dd class="font-medium">{{ entry.value }}</dd></div>
            }
          </dl>
        </div>
        <div class="card">
          <h2 class="font-semibold text-neutral-900">Requests by status</h2>
          <dl class="mt-3 space-y-2 text-sm">
            @for (entry of s.requests_by_status | keyvalue; track entry.key) {
              <div class="flex justify-between"><dt>{{ entry.key | label }}</dt><dd class="font-medium">{{ entry.value }}</dd></div>
            }
          </dl>
        </div>
      </div>
    }
  `,
})
export class AdminDashboardPage {
  protected readonly stats = signal<AdminStats | null>(null);
  protected readonly error = signal('');

  constructor() {
    inject(AdminService)
      .stats()
      .subscribe({
        next: (s) => this.stats.set(s),
        error: (err) => this.error.set(apiErrorMessage(err)),
      });
  }
}
