import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { API_URL } from '../http/api.config';
import { LoginRequest, RegisterRequest, TokenResponse, User, UserRole } from '../models';

const TOKEN_KEY = 'repairlink.token';
const EXPIRES_KEY = 'repairlink.expiresAt';
const USER_KEY = 'repairlink.user';

/** Auth endpoints (/auth/*) plus the logged-in session (token + user) kept in localStorage. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/auth`;

  private readonly tokenSignal = signal<string | null>(null);
  private readonly userSignal = signal<User | null>(null);

  readonly token = this.tokenSignal.asReadonly();
  readonly user = this.userSignal.asReadonly();
  readonly isLoggedIn = computed(() => this.tokenSignal() !== null);
  readonly role = computed<UserRole | null>(() => this.userSignal()?.role ?? null);

  constructor() {
    this.restoreSession();
  }

  login(data: LoginRequest): Observable<TokenResponse> {
    return this.http.post<TokenResponse>(`${this.url}/login`, data).pipe(tap((res) => this.startSession(res)));
  }

  register(data: RegisterRequest): Observable<User> {
    return this.http.post<User>(`${this.url}/register`, data);
  }

  /** Reload the current user from the API (e.g. after a profile change elsewhere). */
  me(): Observable<User> {
    return this.http.get<User>(`${this.url}/me`).pipe(tap((user) => this.setUser(user)));
  }

  setUser(user: User): void {
    this.userSignal.set(user);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  logout(): void {
    this.tokenSignal.set(null);
    this.userSignal.set(null);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(EXPIRES_KEY);
    localStorage.removeItem(USER_KEY);
  }

  hasRole(...roles: UserRole[]): boolean {
    const role = this.role();
    return role !== null && roles.includes(role);
  }

  /** Where each role lands after login. */
  homeFor(role: UserRole | null = this.role()): string {
    switch (role) {
      case 'admin':
        return '/admin';
      case 'provider':
        return '/provider/dashboard';
      case 'customer':
        return '/search';
      default:
        return '/';
    }
  }

  private startSession(res: TokenResponse): void {
    const expiresAt = Date.now() + res.expires_in * 1000;
    localStorage.setItem(TOKEN_KEY, res.access_token);
    localStorage.setItem(EXPIRES_KEY, String(expiresAt));
    this.tokenSignal.set(res.access_token);
    this.setUser(res.user);
  }

  private restoreSession(): void {
    const token = localStorage.getItem(TOKEN_KEY);
    const expiresAt = Number(localStorage.getItem(EXPIRES_KEY));
    const rawUser = localStorage.getItem(USER_KEY);
    if (!token || !rawUser || !expiresAt || expiresAt <= Date.now()) {
      this.logout();
      return;
    }
    try {
      this.userSignal.set(JSON.parse(rawUser) as User);
      this.tokenSignal.set(token);
    } catch {
      this.logout();
    }
  }
}
