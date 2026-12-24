import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL, toParams } from '../http/api.config';
import {
  Page,
  PageQuery,
  ProviderProfileInput,
  ProviderReview,
  ProviderSearchQuery,
  ProviderSearchResult,
  ProviderServiceInput,
  ProviderServiceItem,
  ProviderServiceUpdate,
  ServiceProvider,
} from '../models';

/** /providers endpoints: public search and profiles, plus the provider's own profile (/me). */
@Injectable({ providedIn: 'root' })
export class ProviderService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/providers`;

  /** Search near live GPS (lat/lng) or around a town (town_id wins over GPS). */
  search(query: ProviderSearchQuery): Observable<Page<ProviderSearchResult>> {
    return this.http.get<Page<ProviderSearchResult>>(`${this.url}/search`, { params: toParams(query) });
  }

  get(providerId: number): Observable<ServiceProvider> {
    return this.http.get<ServiceProvider>(`${this.url}/${providerId}`);
  }

  reviews(providerId: number, page: PageQuery = {}): Observable<Page<ProviderReview>> {
    return this.http.get<Page<ProviderReview>>(`${this.url}/${providerId}/reviews`, { params: toParams(page) });
  }

  // --- logged-in provider ---

  /** Fails with 409 until the provider has created a profile with saveMyProfile(). */
  myProfile(): Observable<ServiceProvider> {
    return this.http.get<ServiceProvider>(`${this.url}/me`);
  }

  /** Create or update the provider profile. */
  saveMyProfile(data: ProviderProfileInput): Observable<ServiceProvider> {
    return this.http.put<ServiceProvider>(`${this.url}/me`, data);
  }

  addService(data: ProviderServiceInput): Observable<ProviderServiceItem> {
    return this.http.post<ProviderServiceItem>(`${this.url}/me/services`, data);
  }

  updateService(providerServiceId: number, data: ProviderServiceUpdate): Observable<ProviderServiceItem> {
    return this.http.patch<ProviderServiceItem>(`${this.url}/me/services/${providerServiceId}`, data);
  }

  deleteService(providerServiceId: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/me/services/${providerServiceId}`);
  }
}
