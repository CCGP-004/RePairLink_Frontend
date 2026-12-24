import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { apiErrorMessage } from '../../core/http/api-error';
import { Page, Report, ReportStatus } from '../../core/models';
import { AdminService } from '../../core/services/admin.service';
import { Pager } from '../../shared/pager';
import { StatusBadge } from '../../shared/status-badge';

const PAGE_SIZE = 20;

@Component({
  selector: 'app-admin-reports-page',
  imports: [RouterLink, DatePipe, FormsModule, Pager, StatusBadge],
  template: `
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="page-title">Reports</h1>
      <select class="input w-auto" aria-label="Status" (change)="setStatus($any($event.target).value)">
        <option value="open">Open</option>
        <option value="under_review">Under review</option>
        <option value="resolved">Resolved</option>
        <option value="dismissed">Dismissed</option>
        <option value="">All</option>
      </select>
    </div>
    @if (error()) {
      <p class="alert-error mt-4">{{ error() }}</p>
    }
    @if (page(); as p) {
      <ul class="mt-6 space-y-3">
        @for (report of p.items; track report.report_id) {
          <li class="card">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="text-sm">
                <span class="font-medium">Report #{{ report.report_id }}</span>
                · <a [routerLink]="['/providers', report.provider_id]" class="text-brand-600 hover:underline">Provider #{{ report.provider_id }}</a>
                @if (report.request_id) {
                  · <a [routerLink]="['/requests', report.request_id]" class="text-brand-600 hover:underline">Request #{{ report.request_id }}</a>
                }
                · by user #{{ report.reporter_id }}
              </div>
              <app-status-badge [status]="report.status" />
            </div>
            <p class="mt-1 text-xs text-neutral-400">{{ report.created_at | date: 'medium' }}</p>
            <p class="mt-2 text-sm text-neutral-700">{{ report.reason }}</p>

            @if (editingId() === report.report_id) {
              <div class="mt-4 space-y-2 border-t border-neutral-100 pt-4">
                <select class="input w-auto" [(ngModel)]="editStatus" aria-label="New status">
                  <option value="under_review">Under review</option>
                  <option value="resolved">Resolved</option>
                  <option value="dismissed">Dismissed</option>
                  <option value="open">Open</option>
                </select>
                <textarea rows="3" class="input" [(ngModel)]="editNote" placeholder="Resolution note (visible to the customer)"></textarea>
                <div class="flex gap-2">
                  <button type="button" class="btn btn-primary btn-sm" (click)="save(report)">Save</button>
                  <button type="button" class="btn btn-secondary btn-sm" (click)="editingId.set(null)">Cancel</button>
                </div>
              </div>
            } @else {
              @if (report.resolution_note) {
                <p class="mt-2 rounded-lg bg-neutral-50 p-3 text-sm"><span class="font-medium">Note:</span> {{ report.resolution_note }}</p>
              }
              <button type="button" class="btn btn-secondary btn-sm mt-3" (click)="edit(report)">Handle</button>
            }
          </li>
        } @empty {
          <li class="card text-center text-neutral-500">No reports.</li>
        }
      </ul>
      <app-pager [total]="p.total" [limit]="p.limit" [offset]="offset()" (offsetChange)="load($event)" />
    }
  `,
})
export class AdminReportsPage {
  private readonly admin = inject(AdminService);
  protected readonly page = signal<Page<Report> | null>(null);
  protected readonly offset = signal(0);
  protected readonly status = signal<ReportStatus | undefined>('open');
  protected readonly error = signal('');

  protected readonly editingId = signal<number | null>(null);
  protected editStatus: ReportStatus = 'under_review';
  protected editNote = '';

  constructor() {
    this.load();
  }

  protected setStatus(value: string): void {
    this.status.set((value || undefined) as ReportStatus | undefined);
    this.load();
  }

  protected load(offset = 0): void {
    this.offset.set(offset);
    this.admin.reports({ status: this.status(), limit: PAGE_SIZE, offset }).subscribe({
      next: (page) => this.page.set(page),
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }

  protected edit(report: Report): void {
    this.editStatus = report.status === 'open' ? 'under_review' : report.status;
    this.editNote = report.resolution_note ?? '';
    this.editingId.set(report.report_id);
  }

  protected save(report: Report): void {
    this.admin
      .updateReport(report.report_id, { status: this.editStatus, resolution_note: this.editNote.trim() || null })
      .subscribe({
        next: () => {
          this.editingId.set(null);
          this.load(this.offset());
        },
        error: (err) => this.error.set(apiErrorMessage(err)),
      });
  }
}
