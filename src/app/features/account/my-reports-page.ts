import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { apiErrorMessage } from '../../core/http/api-error';
import { Page, Report } from '../../core/models';
import { ReportService } from '../../core/services/report.service';
import { Pager } from '../../shared/pager';
import { StatusBadge } from '../../shared/status-badge';

const PAGE_SIZE = 10;

/** Reports the customer has filed against providers, with the admin's outcome. */
@Component({
  selector: 'app-my-reports-page',
  imports: [RouterLink, DatePipe, Pager, StatusBadge],
  template: `
    <div class="mx-auto max-w-3xl px-4 py-8">
      <h1 class="page-title">My reports</h1>
      @if (error()) {
        <p class="alert-error mt-4">{{ error() }}</p>
      }
      @if (page(); as p) {
        @if (p.items.length === 0) {
          <div class="card mt-6 text-center text-neutral-500">You have not reported any provider.</div>
        }
        <ul class="mt-6 space-y-3">
          @for (report of p.items; track report.report_id) {
            <li class="card">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <a [routerLink]="['/providers', report.provider_id]" class="font-medium text-brand-600 hover:underline">
                  Provider #{{ report.provider_id }}
                </a>
                <app-status-badge [status]="report.status" />
              </div>
              <p class="mt-1 text-xs text-neutral-400">{{ report.created_at | date: 'medium' }}</p>
              <p class="mt-2 text-sm text-neutral-700">{{ report.reason }}</p>
              @if (report.resolution_note) {
                <p class="mt-2 rounded-lg bg-neutral-50 p-3 text-sm">
                  <span class="font-medium">Admin note:</span> {{ report.resolution_note }}
                </p>
              }
            </li>
          }
        </ul>
        <app-pager [total]="p.total" [limit]="p.limit" [offset]="offset()" (offsetChange)="load($event)" />
      }
    </div>
  `,
})
export class MyReportsPage {
  private readonly reports = inject(ReportService);
  protected readonly page = signal<Page<Report> | null>(null);
  protected readonly offset = signal(0);
  protected readonly error = signal('');

  constructor() {
    this.load();
  }

  protected load(offset = 0): void {
    this.offset.set(offset);
    this.reports.mine({ limit: PAGE_SIZE, offset }).subscribe({
      next: (page) => this.page.set(page),
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }
}
