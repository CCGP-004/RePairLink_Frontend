import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { apiErrorMessage } from '../../core/http/api-error';
import { Inquiry, InquiryStatus, Page } from '../../core/models';
import { AdminService } from '../../core/services/admin.service';
import { Pager } from '../../shared/pager';
import { StatusBadge } from '../../shared/status-badge';

const PAGE_SIZE = 20;

@Component({
  selector: 'app-admin-inquiries-page',
  imports: [DatePipe, FormsModule, Pager, StatusBadge],
  template: `
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="page-title">Inquiries</h1>
      <select class="input w-auto" aria-label="Status" (change)="setStatus($any($event.target).value)">
        <option value="open">Open</option>
        <option value="in_progress">In progress</option>
        <option value="resolved">Resolved</option>
        <option value="">All</option>
      </select>
    </div>
    @if (error()) {
      <p class="alert-error mt-4">{{ error() }}</p>
    }
    @if (page(); as p) {
      <ul class="mt-6 space-y-3">
        @for (inquiry of p.items; track inquiry.inquiry_id) {
          <li class="card">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="font-medium">{{ inquiry.subject }}</span>
              <app-status-badge [status]="inquiry.status" />
            </div>
            <p class="mt-1 text-xs text-neutral-400">From user #{{ inquiry.user_id }} · {{ inquiry.created_at | date: 'medium' }}</p>
            <p class="mt-2 whitespace-pre-line text-sm text-neutral-700">{{ inquiry.message }}</p>

            @if (editingId() === inquiry.inquiry_id) {
              <div class="mt-4 space-y-2 border-t border-neutral-100 pt-4">
                <textarea rows="4" class="input" [(ngModel)]="reply" placeholder="Your reply to the user"></textarea>
                <select class="input w-auto" [(ngModel)]="replyStatus" aria-label="Status">
                  <option value="in_progress">In progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="open">Open</option>
                </select>
                <div class="flex gap-2">
                  <button type="button" class="btn btn-primary btn-sm" (click)="save(inquiry)">Send</button>
                  <button type="button" class="btn btn-secondary btn-sm" (click)="editingId.set(null)">Cancel</button>
                </div>
              </div>
            } @else {
              @if (inquiry.admin_response) {
                <p class="mt-2 border-l-2 border-brand-600 bg-neutral-50 p-3 text-sm"><span class="font-medium">Reply:</span> {{ inquiry.admin_response }}</p>
              }
              <button type="button" class="btn btn-secondary btn-sm mt-3" (click)="edit(inquiry)">
                {{ inquiry.admin_response ? 'Edit reply' : 'Reply' }}
              </button>
            }
          </li>
        } @empty {
          <li class="card text-center text-neutral-500">No inquiries.</li>
        }
      </ul>
      <app-pager [total]="p.total" [limit]="p.limit" [offset]="offset()" (offsetChange)="load($event)" />
    }
  `,
})
export class AdminInquiriesPage {
  private readonly admin = inject(AdminService);
  protected readonly page = signal<Page<Inquiry> | null>(null);
  protected readonly offset = signal(0);
  protected readonly status = signal<InquiryStatus | undefined>('open');
  protected readonly error = signal('');

  protected readonly editingId = signal<number | null>(null);
  protected reply = '';
  protected replyStatus: InquiryStatus = 'resolved';

  constructor() {
    this.load();
  }

  protected setStatus(value: string): void {
    this.status.set((value || undefined) as InquiryStatus | undefined);
    this.load();
  }

  protected load(offset = 0): void {
    this.offset.set(offset);
    this.admin.inquiries({ status: this.status(), limit: PAGE_SIZE, offset }).subscribe({
      next: (page) => this.page.set(page),
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }

  protected edit(inquiry: Inquiry): void {
    this.reply = inquiry.admin_response ?? '';
    this.replyStatus = 'resolved';
    this.editingId.set(inquiry.inquiry_id);
  }

  protected save(inquiry: Inquiry): void {
    this.admin
      .updateInquiry(inquiry.inquiry_id, { status: this.replyStatus, admin_response: this.reply.trim() || null })
      .subscribe({
        next: () => {
          this.editingId.set(null);
          this.load(this.offset());
        },
        error: (err) => this.error.set(apiErrorMessage(err)),
      });
  }
}
