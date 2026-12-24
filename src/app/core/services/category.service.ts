import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay, tap } from 'rxjs';

import { API_URL } from '../http/api.config';
import { Category, CategoryInput } from '../models';

/** /categories endpoints: service categories (electrician, plumber, ...). */
@Injectable({ providedIn: 'root' })
export class CategoryService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/categories`;
  private all$?: Observable<Category[]>;

  /** All categories, fetched once and cached. */
  list(): Observable<Category[]> {
    this.all$ ??= this.http.get<Category[]>(this.url).pipe(shareReplay(1));
    return this.all$;
  }

  get(categoryId: number): Observable<Category> {
    return this.http.get<Category>(`${this.url}/${categoryId}`);
  }

  // --- admin ---

  create(data: CategoryInput): Observable<Category> {
    return this.http.post<Category>(this.url, data).pipe(tap(() => this.clearCache()));
  }

  update(categoryId: number, data: Partial<CategoryInput>): Observable<Category> {
    return this.http.patch<Category>(`${this.url}/${categoryId}`, data).pipe(tap(() => this.clearCache()));
  }

  delete(categoryId: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${categoryId}`).pipe(tap(() => this.clearCache()));
  }

  private clearCache(): void {
    this.all$ = undefined;
  }
}
