import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable, filter, merge } from 'rxjs';

import { apiErrorMessage } from '../../core/http/api-error';
import { ServiceRequestDetail } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { RealtimeService } from '../../core/services/realtime.service';
import { ReportService } from '../../core/services/report.service';
import { RequestService } from '../../core/services/request.service';
import { LabelPipe } from '../../shared/label.pipe';
import { StarRating } from '../../shared/star-rating';
import { StatusBadge } from '../../shared/status-badge';

/** One request. Shows the actions that fit the user's role and the request's status. */
@Component({
  selector: 'app-request-detail-page',
  imports: [RouterLink, DatePipe, DecimalPipe, ReactiveFormsModule, LabelPipe, StarRating, StatusBadge],
  templateUrl: './request-detail-page.html',
})
export class RequestDetailPage implements OnInit {
  private readonly requests = inject(RequestService);
  private readonly reports = inject(ReportService);
  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly auth = inject(AuthService);

  /** Route param :id */
  readonly id = input.required<string>();

  protected readonly request = signal<ServiceRequestDetail | null>(null);
  protected readonly error = signal('');
  protected readonly actionError = signal('');
  protected readonly busy = signal(false);
  protected readonly notice = signal('');

  protected readonly isProvider = computed(() => this.auth.role() === 'provider');
  protected readonly isCustomer = computed(() => this.auth.role() === 'customer');
  protected readonly contact = computed(() => {
    const r = this.request();
    if (!r) return null;
    return this.isProvider() ? r.customer_contact : r.provider_contact;
  });
  protected readonly mapUrl = computed(() => {
    const r = this.request();
    return r?.latitude != null && r.longitude != null
      ? `https://www.google.com/maps?q=${r.latitude},${r.longitude}`
      : null;
  });

  // provider forms
  protected readonly showReject = signal(false);
  protected readonly rejectForm = this.fb.group({ reason: ['', Validators.maxLength(500)] });
  protected readonly showFee = signal(false);
  protected readonly feeForm = this.fb.group({
    amount: [0, [Validators.required, Validators.min(1)]],
    reason: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(500)]],
    is_multi_day_job: [true],
  });

  // customer forms
  protected readonly rating = signal(0);
  protected readonly reviewForm = this.fb.group({ comment: ['', Validators.maxLength(1000)] });
  protected readonly showReport = signal(false);
  protected readonly reportForm = this.fb.group({
    reason: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(2000)]],
  });

  constructor() {
    const realtime = inject(RealtimeService);
    merge(
      realtime.on('request.status_changed').pipe(filter((e) => e.request_id === this.requestId())),
      realtime.on('request.inspection_fee_added').pipe(filter((e) => e.request_id === this.requestId())),
    )
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.load());
  }

  ngOnInit(): void {
    this.load();
  }

  private requestId(): number {
    return Number(this.id());
  }

  protected load(): void {
    this.requests.get(this.requestId()).subscribe({
      next: (r) => {
        this.request.set(r);
        this.error.set('');
      },
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }

  // --- provider actions ---

  protected accept(): void {
    this.run(this.requests.accept(this.requestId()), 'Request accepted. The customer can now see your contact details.');
  }

  protected reject(): void {
    this.run(this.requests.reject(this.requestId(), this.rejectForm.getRawValue().reason), 'Request declined.', () =>
      this.showReject.set(false),
    );
  }

  protected complete(): void {
    if (confirm('Mark this job as completed?')) {
      this.run(this.requests.complete(this.requestId()), 'Job marked as completed.');
    }
  }

  protected addFee(): void {
    if (this.feeForm.invalid) {
      this.feeForm.markAllAsTouched();
      return;
    }
    this.run(this.requests.addInspectionFee(this.requestId(), this.feeForm.getRawValue()), 'Inspection fee added.', () => {
      this.showFee.set(false);
      this.feeForm.reset();
    });
  }

  // --- customer actions ---

  protected submitReview(): void {
    if (this.rating() < 1) {
      this.actionError.set('Choose a star rating.');
      return;
    }
    const comment = this.reviewForm.getRawValue().comment.trim() || null;
    this.run(this.requests.review(this.requestId(), { rating: this.rating(), comment }), 'Thanks for your review!');
  }

  protected submitReport(): void {
    const r = this.request();
    if (!r || this.reportForm.invalid) {
      this.reportForm.markAllAsTouched();
      return;
    }
    this.run(
      this.reports.create({
        provider_id: r.provider.provider_id,
        request_id: r.request_id,
        reason: this.reportForm.getRawValue().reason,
      }),
      'Your report was sent to the admins.',
      () => {
        this.showReport.set(false);
        this.reportForm.reset();
      },
    );
  }

  /** Run an action, then reload the request so status, fees and review are current. */
  private run(action: Observable<unknown>, success: string, after?: () => void): void {
    this.busy.set(true);
    this.actionError.set('');
    this.notice.set('');
    action.subscribe({
      next: () => {
        this.busy.set(false);
        this.notice.set(success);
        after?.();
        this.load();
      },
      error: (err) => {
        this.busy.set(false);
        this.actionError.set(apiErrorMessage(err));
      },
    });
  }
}
