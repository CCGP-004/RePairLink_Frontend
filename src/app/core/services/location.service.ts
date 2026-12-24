import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay, tap } from 'rxjs';

import { API_URL, toParams } from '../http/api.config';
import { NearestTown, Town, TownInput } from '../models';

/** /locations/towns endpoints. Towns are used for the manual location override (e.g. Matale). */
@Injectable({ providedIn: 'root' })
export class LocationService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/locations/towns`;
  private allTowns$?: Observable<Town[]>;

  /** All towns, fetched once and cached. */
  towns(): Observable<Town[]> {
    this.allTowns$ ??= this.http.get<Town[]>(this.url).pipe(shareReplay(1));
    return this.allTowns$;
  }

  search(q: string): Observable<Town[]> {
    return this.http.get<Town[]>(this.url, { params: toParams({ q }) });
  }

  nearest(lat: number, lng: number): Observable<NearestTown> {
    return this.http.get<NearestTown>(`${this.url}/nearest`, { params: toParams({ lat, lng }) });
  }

  get(townId: number): Observable<Town> {
    return this.http.get<Town>(`${this.url}/${townId}`);
  }

  // --- admin ---

  create(data: TownInput): Observable<Town> {
    return this.http.post<Town>(this.url, data).pipe(tap(() => this.clearCache()));
  }

  update(townId: number, data: Partial<TownInput>): Observable<Town> {
    return this.http.patch<Town>(`${this.url}/${townId}`, data).pipe(tap(() => this.clearCache()));
  }

  delete(townId: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${townId}`).pipe(tap(() => this.clearCache()));
  }

  private clearCache(): void {
    this.allTowns$ = undefined;
  }
}
