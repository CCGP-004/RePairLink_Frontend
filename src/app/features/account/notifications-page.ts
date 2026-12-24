import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';

import { apiErrorMessage } from '../../core/http/api-error';
import { AppNotification, Page } from '../../core/models';
import { NotificationService } from '../../core/services/notification.service';
import { RealtimeService } from '../../core/services/realtime.service';
import { Pager } from '../../shared/pager';

const PAGE_SIZE = 20;

@Component({
  selector: 'app-notifications-page',
  imports: [DatePipe, Pager],
  templateUrl: './notifications-page.html',
})
export class NotificationsPage {
  protected readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);

  protected readonly page = signal<Page<AppNotification> | null>(null);
  protected readonly offset = signal(0);
  protected readonly unreadOnly = signal(false);
  protected readonly error = signal('');

  constructor() {
    this.load();
    inject(RealtimeService)
      .on('notification')
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.load(this.offset()));
  }

  protected load(offset = 0): void {
    this.offset.set(offset);
    this.notifications.list({ unread_only: this.unreadOnly() || undefined, limit: PAGE_SIZE, offset }).subscribe({
      next: (page) => this.page.set(page),
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }

  protected toggleUnreadOnly(): void {
    this.unreadOnly.update((v) => !v);
    this.load();
  }

  protected open(n: AppNotification): void {
    const go = () => {
      if (n.request_id) void this.router.navigate(['/requests', n.request_id]);
    };
    if (n.is_read) {
      go();
      return;
    }
    this.notifications.markRead(n.notification_id).subscribe({
      next: (updated) => {
        this.page.update((p) =>
          p ? { ...p, items: p.items.map((i) => (i.notification_id === updated.notification_id ? updated : i)) } : p,
        );
        go();
      },
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }

  protected markAllRead(): void {
    this.notifications.markAllRead().subscribe({
      next: () => this.load(this.offset()),
      error: (err) => this.error.set(apiErrorMessage(err)),
    });
  }
}
