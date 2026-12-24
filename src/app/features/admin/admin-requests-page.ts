import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { apiErrorMessage } from '../../core/http/api-error';
import { Page, RequestStatus, ServiceRequest } from '../../core/models';
import { RequestService } from '../../core/services/request.service';
import { LabelPipe } from '../../shared/label.pipe';
import { Pager } from '../../shared/pager';
import { StatusBadge } from '../../shared/status-badge';

const PAGE_SIZE = 20;

/** All service requests on the platform (GET /requests returns everything for admins). */
@Component({
  selector: 'app-admin-requests-page',
  imports: [RouterLink, DatePipe, LabelPipe, Pager, StatusBadge],
  template: `
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="page-title">Requests</h1>
      <div class="flex gap-2">
        <select class="input w-auto" aria-label="Status" (change)="setStatus($any($event.target).value)">
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="accepted">Accepted</option>
          <option value="completed">Completed</option>
          <option value="rejected">Rejected</option>
        </select>
        <label class="flex items-center gap-2 text-sm">
          <input type="checkbox" class="h-4 w-4" [checked]="emergencyOnly()" (change)="toggleEmergency()" /> Emergencies
        </label>
      </div>
    </div>
    @if (error()) {
      <p class="alert-error mt-4">{{ error() }}</p>
    }
    @if (page(); as p) {
      <div class="card mt-6 overflow-x-auto p-0">
        <table class="table">
          <thead>
            <tr><th>#</th><th>Service</th><th>Customer</th><th>Provider</th><th>Visit</th><th>Created</th><th>Status</th></tr>
          </thead>
          <tbody>
            @for (r of p.items; track r.request_id) {
              <tr>
                <td><a [routerLink]="['/requests', r.request_id]" class="text-brand-600 hover:underline">{{ r.request_id }}</a></td>
                <td>
                  {{ r.category.name }}
                  @if (r.is_emergency) { <span class="ml-1 rounded bg-red-100 px-1.5 text-xs text-red-700">Emergency</span> }
                </td>
                <td>{{ r.customer.full_name }}</td>
                <td>{{ r.provider.business_name }}</td>
                <td>{{ r.fulfillment_mode | label }}</td>
                <td>{{ r.created_at | date: 'short' }}</td>
                <td><app-status-badge [status]="r.status" /></td>
              </tr>
            } @empty {
              <tr><td colspan="7" class="py-6 text-center text-slate-500">No requests.</td></tr>
            }
          </tbody>
        </table>
      </div>
      <app-pager [total]="p.total" [limit]="p.limit" [offset]="offset()" (offsetChange)="load($event)" />
    }
  `,
})
export class AdminRequestsPage {
  private readonly requests = inject(RequestService);
  protected readonly page = signal<Page<ServiceRequest> | null>(null);
  protected readonly offset = signal(0);
  protected readonly status = signal<RequestStatus | undefined>(undefined);
  protected readonly emergencyOnly = signal(false);
  protected readonly error = signal('');

  constructor() {
    this.load();
  }

  protected setStatus(value: string): void {
    this.status.set((value || undefined) as RequestStatus | undefined);
    this.load();
  }

  protected toggleEmergency(): void {
    this.emergencyOnly.update((v) => !v);
    this.load();
  }

  protected load(offset = 0): void {
    this.offset.set(offset);
    this.requests
      .list({ status: this.status(), is_emergency: this.emergencyOnly() || undefined, limit: PAGE_SIZE, offset })
      .subscribe({
        next: (page) => this.page.set(page),
        error: (err) => this.error.set(apiErrorMessage(err)),
      });
  }
}
