import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { apiErrorMessage } from '../../core/http/api-error';
import { Page, ProviderReview, ServiceProvider } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { ProviderService } from '../../core/services/provider.service';
import { ReportService } from '../../core/services/report.service';
import { LabelPipe } from '../../shared/label.pipe';
import { Pager } from '../../shared/pager';
import { StarRating } from '../../shared/star-rating';

const REVIEW_PAGE_SIZE = 5;

@Component({
  selector: 'app-provider-detail-page',
  imports: [RouterLink, DatePipe, DecimalPipe, ReactiveFormsModule, LabelPipe, Pager, StarRating],
  templateUrl: './provider-detail-page.html',
})
export class ProviderDetailPage implements OnInit {
  private readonly providers = inject(ProviderService);
  private readonly reports = inject(ReportService);
  protected readonly auth = inject(AuthService);

  /** Route param :id */
  readonly id = input.required<string>();
  /** ?emergency=1 carried from the search, passed on to the request form. */
  readonly emergency = input<string>();

  protected readonly provider = signal<ServiceProvider | null>(null);
  protected readonly reviews = signal<Page<ProviderReview> | null>(null);
  protected readonly reviewOffset = signal(0);
  protected readonly error = signal('');

  protected readonly showReport = signal(false);
  protected readonly reportSent = signal(false);
  protected readonly reportError = signal('');
  protected readonly reportForm = inject(FormBuilder).nonNullable.group({
    reason: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(2000)]],
  });

  ngOnInit(): void {
    this.providers.get(Number(this.id())).subscribe({
      next: (p) => this.provider.set(p),
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
    this.loadReviews(0);
  }

  protected loadReviews(offset: number): void {
    this.reviewOffset.set(offset);
    this.providers.reviews(Number(this.id()), { limit: REVIEW_PAGE_SIZE, offset }).subscribe({
      next: (page) => this.reviews.set(page),
      error: () => this.reviews.set(null),
    });
  }

  protected sendReport(): void {
    const provider = this.provider();
    if (!provider || this.reportForm.invalid) {
      this.reportForm.markAllAsTouched();
      return;
    }
    this.reportError.set('');
    this.reports.create({ provider_id: provider.provider_id, reason: this.reportForm.getRawValue().reason }).subscribe({
      next: () => {
        this.reportSent.set(true);
        this.showReport.set(false);
        this.reportForm.reset();
      },
      error: (err) => this.reportError.set(apiErrorMessage(err)),
    });
  }
}
