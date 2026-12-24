import { DestroyRef, Injectable, effect, inject, signal } from '@angular/core';
import { Observable, Subject, filter, map } from 'rxjs';

import { realtimeUrl } from '../http/api.config';
import { RealtimeEvent } from '../models';
import { AuthService } from './auth.service';
import { NotificationService } from './notification.service';

type EventName = RealtimeEvent['event'];
type EventData<E extends EventName> = Extract<RealtimeEvent, { event: E }>['data'];

const PING_INTERVAL_MS = 30_000;
const MAX_RETRY_DELAY_MS = 30_000;
/** Close code the API uses for an invalid token or a deactivated account. */
const POLICY_VIOLATION = 1008;

/**
 * WebSocket connection to /api/v1/ws. Connects automatically while the user is logged in,
 * reconnects with back-off, and keeps the unread notification badge in sync.
 */
@Injectable({ providedIn: 'root' })
export class RealtimeService {
  private readonly auth = inject(AuthService);
  private readonly notifications = inject(NotificationService);

  private socket: WebSocket | null = null;
  private pingTimer?: ReturnType<typeof setInterval>;
  private retryTimer?: ReturnType<typeof setTimeout>;
  private retries = 0;
  private readonly events$ = new Subject<RealtimeEvent>();

  readonly connected = signal(false);

  constructor() {
    effect(() => {
      const token = this.auth.token();
      this.disconnect();
      if (token) {
        this.notifications.refreshUnread();
        this.connect(token);
      } else {
        this.notifications.unread.set(0);
      }
    });
    inject(DestroyRef).onDestroy(() => this.disconnect());
  }

  /** Listen to one event type, e.g. on('request.status_changed'). */
  on<E extends EventName>(name: E): Observable<EventData<E>> {
    return this.events$.pipe(
      filter((msg): msg is Extract<RealtimeEvent, { event: E }> => msg.event === name),
      map((msg) => msg.data as EventData<E>),
    );
  }

  private connect(token: string): void {
    const socket = new WebSocket(realtimeUrl(token));
    this.socket = socket;

    socket.onopen = () => {
      this.retries = 0;
      this.connected.set(true);
      this.pingTimer = setInterval(() => this.send({ type: 'ping' }), PING_INTERVAL_MS);
    };

    socket.onmessage = (e: MessageEvent<string>) => {
      let msg: RealtimeEvent;
      try {
        msg = JSON.parse(e.data) as RealtimeEvent;
      } catch {
        return;
      }
      if (msg.event === 'notification') {
        this.notifications.unread.update((n) => n + 1);
      }
      this.events$.next(msg);
    };

    socket.onclose = (e) => {
      if (this.socket !== socket) {
        return; // replaced by a newer connection
      }
      this.cleanup();
      if (e.code === POLICY_VIOLATION) {
        this.auth.logout(); // token rejected or account deactivated
        return;
      }
      const delay = Math.min(1000 * 2 ** this.retries, MAX_RETRY_DELAY_MS);
      this.retries++;
      this.retryTimer = setTimeout(() => {
        const current = this.auth.token();
        if (current) {
          this.connect(current);
        }
      }, delay);
    };
  }

  private send(payload: unknown): void {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(payload));
    }
  }

  private disconnect(): void {
    clearTimeout(this.retryTimer);
    const socket = this.socket;
    this.cleanup();
    socket?.close();
  }

  private cleanup(): void {
    clearInterval(this.pingTimer);
    this.socket = null;
    this.connected.set(false);
  }
}
