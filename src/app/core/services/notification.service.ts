import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { API_URL, toParams } from '../http/api.config';
import { AppNotification, MessageOut, NotificationQuery, Page, UnreadCount } from '../models';

/** /notifications endpoints, plus the unread badge count shown in the navbar. */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/notifications`;

  /** Unread notifications, kept up to date by the API and the WebSocket. */
  readonly unread = signal(0);

  list(query: NotificationQuery = {}): Observable<Page<AppNotification>> {
    return this.http.get<Page<AppNotification>>(this.url, { params: toParams(query) });
  }

  refreshUnread(): void {
    this.http.get<UnreadCount>(`${this.url}/unread-count`).subscribe({
      next: (res) => this.unread.set(res.unread),
      error: () => this.unread.set(0),
    });
  }

  markRead(notificationId: number): Observable<AppNotification> {
    return this.http
      .post<AppNotification>(`${this.url}/${notificationId}/read`, {})
      .pipe(tap(() => this.unread.update((n) => Math.max(0, n - 1))));
  }

  markAllRead(): Observable<MessageOut> {
    return this.http.post<MessageOut>(`${this.url}/read-all`, {}).pipe(tap(() => this.unread.set(0)));
  }
}
