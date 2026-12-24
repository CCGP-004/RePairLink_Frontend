import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { apiErrorMessage } from '../../core/http/api-error';
import { AdminLog, AdminStats } from '../../core/models';
import { AdminService } from '../../core/services/admin.service';

/** A-01 Admin dashboard: stat cards, alerts and recent activity. */
@Component({
  selector: 'app-admin-dashboard-page',
  imports: [RouterLink, DatePipe, DecimalPipe],
  template: `
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 class="page-title">Admin dashboard</h1>
        <p class="mt-1 text-sm text-neutral-500">Platform activity for today, {{ today | date: 'd MMMM' }}.</p>
      </div>
      <button type="button" class="btn btn-primary btn-sm" [disabled]="!stats()" (click)="exportReport()">Export report</button>
    </div>

    @if (error()) {
      <p class="alert-error mt-4">{{ error() }}</p>
    }

    @if (stats(); as s) {
      <div class="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
        @for (card of cards(); track card.label; let first = $first) {
          <a [routerLink]="card.link" class="card p-4 hover:border-neutral-900" [class.border-t-2]="first" [class.border-t-brand-600]="first">
            <div class="text-2xl font-semibold text-neutral-900">{{ card.value | number }}</div>
            <div class="mt-1 text-xs text-neutral-500">{{ card.label }}</div>
          </a>
        }
      </div>

      @if (s.providers_pending_verification || s.emergency_requests_pending) {
        <div class="mt-4 flex flex-col gap-2 bg-ink p-4 text-sm text-white sm:flex-row sm:items-center sm:justify-between">
          <span>
            @if (s.providers_pending_verification) {
              <strong>{{ s.providers_pending_verification }}</strong> provider{{ s.providers_pending_verification === 1 ? '' : 's' }} awaiting verification
            }
            @if (s.providers_pending_verification && s.emergency_requests_pending) { · }
            @if (s.emergency_requests_pending) {
              <strong>{{ s.emergency_requests_pending }}</strong> pending emergency request{{ s.emergency_requests_pending === 1 ? '' : 's' }}
            }
          </span>
          <a [routerLink]="s.providers_pending_verification ? '/admin/providers' : '/admin/requests'" class="btn btn-primary btn-sm">Review now</a>
        </div>
      }
    }

    <div class="mt-8 flex items-center justify-between">
      <h2 class="font-medium text-neutral-900">Recent activity</h2>
      <a routerLink="/admin/logs" class="text-xs text-brand-600 hover:underline">View activity log</a>
    </div>
    <div class="mt-3 overflow-x-auto border border-neutral-300">
      <table class="table">
        <thead>
          <tr><th>Date &amp; time</th><th>Admin</th><th>Action</th><th>Target</th></tr>
        </thead>
        <tbody>
          @for (log of logs(); track log.log_id) {
            <tr>
              <td class="whitespace-nowrap">{{ log.created_at | date: 'd MMM, HH:mm' }}</td>
              <td>{{ log.admin_id ? 'Admin #' + log.admin_id : '—' }}</td>
              <td>{{ log.action }}</td>
              <td class="font-medium">{{ log.target_type }} #{{ log.target_id }}</td>
            </tr>
          } @empty {
            <tr><td colspan="4" class="py-6 text-center text-neutral-500">No admin activity yet.</td></tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class AdminDashboardPage {
  private readonly admin = inject(AdminService);

  protected readonly today = new Date();
  protected readonly stats = signal<AdminStats | null>(null);
  protected readonly logs = signal<AdminLog[]>([]);
  protected readonly error = signal('');

  protected readonly cards = computed(() => {
    const s = this.stats();
    if (!s) return [];
    const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);
    return [
      { label: 'Total users', value: sum(s.users_by_role), link: '/admin/users' },
      { label: 'Providers', value: s.users_by_role['provider'] ?? 0, link: '/admin/providers' },
      { label: 'Requests', value: sum(s.requests_by_status), link: '/admin/requests' },
      { label: 'Open reports', value: s.open_reports, link: '/admin/reports' },
      { label: 'Open inquiries', value: s.open_inquiries, link: '/admin/inquiries' },
    ];
  });

  constructor() {
    forkJoin({ stats: this.admin.stats(), logs: this.admin.logs({ limit: 6 }) }).subscribe({
      next: ({ stats, logs }) => {
        this.stats.set(stats);
        this.logs.set(logs.items);
      },
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }

  /** Download the current stats and recent activity as a CSV file. */
  protected exportReport(): void {
    const s = this.stats();
    if (!s) return;
    const rows: (string | number)[][] = [['Section', 'Item', 'Value']];
    for (const [role, n] of Object.entries(s.users_by_role)) rows.push(['Users by role', role, n]);
    for (const [status, n] of Object.entries(s.requests_by_status)) rows.push(['Requests by status', status, n]);
    rows.push(['Moderation', 'Providers pending verification', s.providers_pending_verification]);
    rows.push(['Moderation', 'Open reports', s.open_reports]);
    rows.push(['Moderation', 'Open inquiries', s.open_inquiries]);
    rows.push(['Moderation', 'Pending emergency requests', s.emergency_requests_pending]);
    for (const log of this.logs()) {
      rows.push(['Recent activity', `${log.created_at} admin #${log.admin_id ?? '-'}`, `${log.action} ${log.target_type} #${log.target_id}`]);
    }
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `repairlink-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
}
