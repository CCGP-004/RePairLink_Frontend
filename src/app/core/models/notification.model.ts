import { PageQuery } from './common.model';
import { InspectionFee, RequestStatus } from './request.model';

export interface AppNotification {
  notification_id: number;
  user_id: number;
  request_id: number | null;
  /** Machine-readable event, e.g. "request.accepted". */
  type: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface UnreadCount {
  unread: number;
}

export interface NotificationQuery extends PageQuery {
  unread_only?: boolean;
}

/** Messages pushed by the backend over the WebSocket (/api/v1/ws). */
export type RealtimeEvent =
  | { event: 'connected'; data: unknown }
  | { event: 'pong'; data: unknown }
  | { event: 'notification'; data: AppNotification }
  | {
      event: 'request.status_changed';
      data: { request_id: number; status: RequestStatus; updated_at: string };
    }
  | { event: 'request.inspection_fee_added'; data: InspectionFee };
