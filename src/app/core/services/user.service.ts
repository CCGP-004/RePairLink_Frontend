import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { API_URL } from '../http/api.config';
import { MessageOut, PasswordChange, User, UserUpdate } from '../models';
import { AuthService } from './auth.service';

/** /users/me endpoints: the logged-in user's own account. */
@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly url = `${API_URL}/users`;

  updateMe(data: UserUpdate): Observable<User> {
    return this.http.patch<User>(`${this.url}/me`, data).pipe(tap((user) => this.auth.setUser(user)));
  }

  changePassword(data: PasswordChange): Observable<MessageOut> {
    return this.http.post<MessageOut>(`${this.url}/me/change-password`, data);
  }
}
