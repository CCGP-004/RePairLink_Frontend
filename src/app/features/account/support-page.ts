import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { apiErrorMessage } from '../../core/http/api-error';
import { Inquiry, Page } from '../../core/models';
import { InquiryService } from '../../core/services/inquiry.service';
import { Pager } from '../../shared/pager';
import { StatusBadge } from '../../shared/status-badge';

const PAGE_SIZE = 10;

/** Send an inquiry to the admins and read their replies. */
@Component({
  selector: 'app-support-page',
  imports: [ReactiveFormsModule, DatePipe, Pager, StatusBadge],
  templateUrl: './support-page.html',
})
export class SupportPage {
  private readonly inquiries = inject(InquiryService);

  protected readonly page = signal<Page<Inquiry> | null>(null);
  protected readonly offset = signal(0);
  protected readonly error = signal('');
  protected readonly sent = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    subject: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(200)]],
    message: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(5000)]],
  });

  constructor() {
    this.load();
  }

  protected load(offset = 0): void {
    this.offset.set(offset);
    this.inquiries.mine({ limit: PAGE_SIZE, offset }).subscribe({
      next: (page) => this.page.set(page),
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.error.set('');
    this.sent.set(false);
    this.inquiries.create(this.form.getRawValue()).subscribe({
      next: () => {
        this.sent.set(true);
        this.form.reset();
        this.load();
      },
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }
}
