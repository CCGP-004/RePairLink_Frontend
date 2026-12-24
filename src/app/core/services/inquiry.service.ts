import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL, toParams } from '../http/api.config';
import { Inquiry, InquiryCreate, Page, PageQuery } from '../models';

/** /inquiries endpoints: questions sent to the admins (support). */
@Injectable({ providedIn: 'root' })
export class InquiryService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/inquiries`;

  create(data: InquiryCreate): Observable<Inquiry> {
    return this.http.post<Inquiry>(this.url, data);
  }

  mine(page: PageQuery = {}): Observable<Page<Inquiry>> {
    return this.http.get<Page<Inquiry>>(`${this.url}/mine`, { params: toParams(page) });
  }
}
