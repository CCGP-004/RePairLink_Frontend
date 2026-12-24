import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { merge } from 'rxjs';

import { apiErrorMessage } from '../../core/http/api-error';
import { Page, RequestStatus, ServiceRequest } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { RealtimeService } from '../../core/services/realtime.service';
import { RequestService } from '../../core/services/request.service';
import { Pager } from '../../shared/pager';
import { RequestCard } from '../../shared/request-card';

const PAGE_SIZE = 10;
const STATUSES: RequestStatus[] = ['pending', 'accepted', 'completed', 'rejected'];

/**
 * "My requests" for customers, incoming requests / active jobs for providers.
 * The status tab lives in the URL (?status=pending) so the sidebar links can open a tab.
 */
@Component({
  selector: 'app-request-list-page',
  imports: [RouterLink, Pager, RequestCard],
  templateUrl: './request-list-page.html',
})
export class RequestListPage {
  private readonly requests = inject(RequestService);
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);

  /** ?status= */
  readonly statusParam = input<string | undefined>(undefined, { alias: 'status' });

  protected readonly status = computed<RequestStatus | null>(() => {
    const s = this.statusParam() as RequestStatus;
    return STATUSES.includes(s) ? s : null;
  });
  protected readonly isProvider = computed(() => this.auth.role() === 'provider');
  protected readonly title = computed(() => {
    if (!this.isProvider()) return 'My requests';
    switch (this.status()) {
      case 'pending':
        return 'Incoming requests';
      case 'accepted':
        return 'Active jobs';
      case 'completed':
        return 'Completed jobs';
      default:
        return 'All requests';
    }
  });
  protected readonly tabs = computed<{ value: RequestStatus | null; label: string }[]>(() => [
    { value: null, label: 'All' },
    { value: 'pending', label: this.isProvider() ? 'New' : 'Pending' },
    { value: 'accepted', label: this.isProvider() ? 'Active' : 'Accepted' },
    { value: 'completed', label: 'Completed' },
    { value: 'rejected', label: this.isProvider() ? 'Declined' : 'Rejected' },
  ]);

  protected readonly emergencyOnly = signal(false);
  protected readonly page = signal<Page<ServiceRequest> | null>(null);
  protected readonly offset = signal(0);
  protected readonly loading = signal(false);
  protected readonly error = signal('');

  constructor() {
    // Reload whenever the status in the URL changes.
    effect(() => {
      this.status();
      untracked(() => this.load());
    });
    const realtime = inject(RealtimeService);
    merge(realtime.on('request.status_changed'), realtime.on('notification'))
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.load(this.offset()));
  }

  protected setStatus(status: RequestStatus | null): void {
    void this.router.navigate([], { queryParams: { status }, replaceUrl: true });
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
