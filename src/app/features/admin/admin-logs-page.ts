import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';

import { apiErrorMessage } from '../../core/http/api-error';
import { AdminLog, Page } from '../../core/models';
import { AdminService } from '../../core/services/admin.service';
import { Pager } from '../../shared/pager';

const PAGE_SIZE = 25;

/** Audit log of every admin action. */
@Component({
  selector: 'app-admin-logs-page',
  imports: [DatePipe, Pager],
  template: `
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="page-title">Audit log</h1>
      <select class="input w-auto" aria-label="Target" (change)="setTarget($any($event.target).value)">
        <option value="">Everything</option>
        <option value="user">Users</option>
        <option value="provider">Providers</option>
        <option value="report">Reports</option>
        <option value="inquiry">Inquiries</option>
        <option value="category">Categories</option>
        <option value="town">Towns</option>
      </select>
    </div>
    @if (error()) {
      <p class="alert-error mt-4">{{ error() }}</p>
    }
    @if (page(); as p) {
      <div class="card mt-6 overflow-x-auto p-0">
        <table class="table">
          <thead><tr><th>When</th><th>Admin</th><th>Action</th><th>Target</th><th>Details</th></tr></thead>
          <tbody>
            @for (log of p.items; track log.log_id) {
              <tr>
                <td class="whitespace-nowrap">{{ log.created_at | date: 'short' }}</td>
                <td>{{ log.admin_id ? '#' + log.admin_id : '—' }}</td>
                <td class="font-medium">{{ log.action }}</td>
                <td>{{ log.target_type }} #{{ log.target_id }}</td>
                <td class="text-neutral-600">{{ log.details ?? '' }}</td>
              </tr>
            } @empty {
              <tr><td colspan="5" class="py-6 text-center text-neutral-500">No entries.</td></tr>
            }
          </tbody>
        </table>
      </div>
      <app-pager [total]="p.total" [limit]="p.limit" [offset]="offset()" (offsetChange)="load($event)" />
    }
  `,
})
export class AdminLogsPage {
  private readonly admin = inject(AdminService);
  protected readonly page = signal<Page<AdminLog> | null>(null);
  protected readonly offset = signal(0);
  protected readonly target = signal<string | undefined>(undefined);
  protected readonly error = signal('');

  constructor() {
    this.load();
  }

  protected setTarget(value: string): void {
    this.target.set(value || undefined);
    this.load();
  }

  protected load(offset = 0): void {
    this.offset.set(offset);
    this.admin.logs({ target_type: this.target(), limit: PAGE_SIZE, offset }).subscribe({
      next: (page) => this.page.set(page),
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }
}
