import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL, toParams } from '../http/api.config';
import {
  AdminInquiryQuery,
  AdminLog,
  AdminLogQuery,
  AdminProviderQuery,
  AdminReportQuery,
  AdminStats,
  AdminUserQuery,
  Inquiry,
  InquiryUpdate,
  Page,
  Report,
  ReportUpdate,
  ServiceProvider,
  User,
} from '../models';

/** /admin endpoints. Every call requires an admin token; each action is audit-logged by the API. */
@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/admin`;

  stats(): Observable<AdminStats> {
    return this.http.get<AdminStats>(`${this.url}/stats`);
  }

  users(query: AdminUserQuery = {}): Observable<Page<User>> {
    return this.http.get<Page<User>>(`${this.url}/users`, { params: toParams(query) });
  }

  setUserActive(userId: number, isActive: boolean): Observable<User> {
    return this.http.patch<User>(`${this.url}/users/${userId}/status`, { is_active: isActive });
  }

  providers(query: AdminProviderQuery = {}): Observable<Page<ServiceProvider>> {
    return this.http.get<Page<ServiceProvider>>(`${this.url}/providers`, { params: toParams(query) });
  }

  setProviderVerified(providerId: number, isVerified: boolean): Observable<ServiceProvider> {
    return this.http.patch<ServiceProvider>(`${this.url}/providers/${providerId}/verification`, {
      is_verified: isVerified,
    });
  }

  reports(query: AdminReportQuery = {}): Observable<Page<Report>> {
    return this.http.get<Page<Report>>(`${this.url}/reports`, { params: toParams(query) });
  }

  updateReport(reportId: number, data: ReportUpdate): Observable<Report> {
    return this.http.patch<Report>(`${this.url}/reports/${reportId}`, data);
  }

  inquiries(query: AdminInquiryQuery = {}): Observable<Page<Inquiry>> {
    return this.http.get<Page<Inquiry>>(`${this.url}/inquiries`, { params: toParams(query) });
  }

  updateInquiry(inquiryId: number, data: InquiryUpdate): Observable<Inquiry> {
    return this.http.patch<Inquiry>(`${this.url}/inquiries/${inquiryId}`, data);
  }

  logs(query: AdminLogQuery = {}): Observable<Page<AdminLog>> {
    return this.http.get<Page<AdminLog>>(`${this.url}/logs`, { params: toParams(query) });
  }
}
