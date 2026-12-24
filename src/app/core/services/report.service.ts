import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL, toParams } from '../http/api.config';
import { Page, PageQuery, Report, ReportCreate } from '../models';

/** /reports endpoints: customers report bad providers. */
@Injectable({ providedIn: 'root' })
export class ReportService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/reports`;

  create(data: ReportCreate): Observable<Report> {
    return this.http.post<Report>(this.url, data);
  }

  mine(page: PageQuery = {}): Observable<Page<Report>> {
    return this.http.get<Page<Report>>(`${this.url}/mine`, { params: toParams(page) });
  }
}
