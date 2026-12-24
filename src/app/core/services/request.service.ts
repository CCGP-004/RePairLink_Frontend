import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL, toParams } from '../http/api.config';
import {
  InspectionFee,
  InspectionFeeCreate,
  Page,
  RequestListQuery,
  Review,
  ReviewCreate,
  ServiceRequest,
  ServiceRequestCreate,
  ServiceRequestDetail,
} from '../models';

/** /requests endpoints: service requests, inspection fees and reviews. */
@Injectable({ providedIn: 'root' })
export class RequestService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/requests`;

  /** Customer sends a Home Visit or Shop Visit request. */
  create(data: ServiceRequestCreate): Observable<ServiceRequestDetail> {
    return this.http.post<ServiceRequestDetail>(this.url, data);
  }

  /** Customers get their requests, providers the requests sent to them, admins all. */
  list(query: RequestListQuery = {}): Observable<Page<ServiceRequest>> {
    return this.http.get<Page<ServiceRequest>>(this.url, { params: toParams(query) });
  }

  get(requestId: number): Observable<ServiceRequestDetail> {
    return this.http.get<ServiceRequestDetail>(`${this.url}/${requestId}`);
  }

  // --- provider actions ---

  accept(requestId: number): Observable<ServiceRequestDetail> {
    return this.http.post<ServiceRequestDetail>(`${this.url}/${requestId}/accept`, {});
  }

  reject(requestId: number, reason?: string | null): Observable<ServiceRequestDetail> {
    return this.http.post<ServiceRequestDetail>(`${this.url}/${requestId}/reject`, { reason: reason || null });
  }

  complete(requestId: number): Observable<ServiceRequestDetail> {
    return this.http.post<ServiceRequestDetail>(`${this.url}/${requestId}/complete`, {});
  }

  /** Add an inspection fee when the job takes more than one day. */
  addInspectionFee(requestId: number, data: InspectionFeeCreate): Observable<InspectionFee> {
    return this.http.post<InspectionFee>(`${this.url}/${requestId}/inspection-fees`, data);
  }

  inspectionFees(requestId: number): Observable<InspectionFee[]> {
    return this.http.get<InspectionFee[]>(`${this.url}/${requestId}/inspection-fees`);
  }

  // --- customer actions ---

  review(requestId: number, data: ReviewCreate): Observable<Review> {
    return this.http.post<Review>(`${this.url}/${requestId}/review`, data);
  }
}
