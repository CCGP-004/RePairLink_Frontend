import { PageQuery } from './common.model';
import { UserRole } from './user.model';

export type ReportStatus = 'open' | 'under_review' | 'resolved' | 'dismissed';
export type InquiryStatus = 'open' | 'in_progress' | 'resolved';

export interface Report {
  report_id: number;
  request_id: number | null;
  reporter_id: number;
  provider_id: number;
  handled_by: number | null;
  reason: string;
  status: ReportStatus;
  resolution_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReportCreate {
  provider_id: number;
  request_id?: number | null;
  reason: string;
}

export interface ReportUpdate {
  status: ReportStatus;
  resolution_note?: string | null;
}

export interface Inquiry {
  inquiry_id: number;
  user_id: number;
  handled_by: number | null;
  subject: string;
  message: string;
  status: InquiryStatus;
  admin_response: string | null;
  created_at: string;
  updated_at: string;
}

export interface InquiryCreate {
  subject: string;
  message: string;
}

export interface InquiryUpdate {
  status?: InquiryStatus | null;
  admin_response?: string | null;
}

export interface AdminLog {
  log_id: number;
  admin_id: number | null;
  action: string;
  target_type: string;
  target_id: number;
  details: string | null;
  created_at: string;
}

export interface AdminStats {
  users_by_role: Record<string, number>;
  requests_by_status: Record<string, number>;
  providers_pending_verification: number;
  open_reports: number;
  open_inquiries: number;
  emergency_requests_pending: number;
}

export interface AdminUserQuery extends PageQuery {
  role?: UserRole;
  is_active?: boolean;
  /** Name or email. */
  q?: string;
}

export interface AdminProviderQuery extends PageQuery {
  is_verified?: boolean;
}

export interface AdminReportQuery extends PageQuery {
  status?: ReportStatus;
  provider_id?: number;
}

export interface AdminInquiryQuery extends PageQuery {
  status?: InquiryStatus;
}

export interface AdminLogQuery extends PageQuery {
  target_type?: string;
}
