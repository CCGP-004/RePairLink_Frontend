import { HttpParams } from '@angular/common/http';
import { environment } from '../../../environments/environment';

/** Base URL of the FastAPI backend, e.g. http://localhost:8000/api/v1. */
export const API_URL = environment.apiUrl.replace(/\/+$/, '');

/** WebSocket URL for real-time events, derived from API_URL (http -> ws, https -> wss). */
export function realtimeUrl(token: string): string {
  const base = /^https?:\/\//.test(API_URL)
    ? API_URL.replace(/^http/, 'ws')
    : `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${API_URL}`;
  return `${base}/ws?token=${encodeURIComponent(token)}`;
}

type QueryValue = string | number | boolean | null | undefined;

/** Build query params, skipping empty values so the API applies its defaults. */
export function toParams(query: object = {}): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(query as Record<string, QueryValue>)) {
    if (value !== null && value !== undefined && value !== '') {
      params = params.set(key, String(value));
    }
  }
  return params;
}
