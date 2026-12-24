import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { merge } from 'rxjs';

import { apiErrorMessage } from '../../core/http/api-error';
import { Page, RequestStatus, ServiceRequest } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { RealtimeService } from '../../core/services/realtime.service';
import { RequestService } from '../../core/services/request.service';
import { LabelPipe } from '../../shared/label.pipe';
import { Pager } from '../../shared/pager';
import { StatusBadge } from '../../shared/status-badge';

const PAGE_SIZE = 10;

/** "My requests" for customers, incoming requests for providers. Refreshes live. */
@Component({
  selector: 'app-request-list-page',
  imports: [RouterLink, DatePipe, LabelPipe, Pager, StatusBadge],
  templateUrl: './request-list-page.html',
})
export class RequestListPage {
  private readonly requests = inject(RequestService);
  protected readonly auth = inject(AuthService);

  protected readonly tabs: { value: RequestStatus | null; label: string }[] = [
    { value: null, label: 'All' },
    { value: 'pending', label: 'Pending' },
    { value: 'accepted', label: 'Accepted' },
    { value: 'completed', label: 'Completed' },
    { value: 'rejected', label: 'Rejected' },
  ];
  protected readonly status = signal<RequestStatus | null>(null);
  protected readonly emergencyOnly = signal(false);
  protected readonly page = signal<Page<ServiceRequest> | null>(null);
  protected readonly offset = signal(0);
  protected readonly loading = signal(false);
  protected readonly error = signal('');

  constructor() {
    this.load();
    const realtime = inject(RealtimeService);
    merge(realtime.on('request.status_changed'), realtime.on('notification'))
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.load(this.offset()));
  }

  protected setStatus(status: RequestStatus | null): void {
    this.status.set(status);
    this.load();
  }

  protected toggleEmergency(): void {
    this.emergencyOnly.update((v) => !v);
    this.load();
  }

  protected load(offset = 0): void {
    this.offset.set(offset);
    this.loading.set(true);
    this.requests
      .list({
        status: this.status() ?? undefined,
        is_emergency: this.emergencyOnly() ? true : undefined,
        limit: PAGE_SIZE,
        offset,
      })
      .subscribe({
        next: (page) => {
          this.page.set(page);
          this.error.set('');
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(apiErrorMessage(err));
          this.loading.set(false);
        },
      });
  }
}
