export type UserRole = 'customer' | 'provider' | 'admin';

export interface User {
  user_id: number;
  full_name: string;
  email: string;
  phone: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  /** Seconds until the token expires. */
  expires_in: number;
  user: User;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  full_name: string;
  email: string;
  phone: string;
  password: string;
  /** Admins cannot self-register. */
  role: 'customer' | 'provider';
}

export interface UserUpdate {
  full_name?: string;
  phone?: string;
}

export interface PasswordChange {
  current_password: string;
  new_password: string;
}

export interface PersonBrief {
  user_id: number;
  full_name: string;
}

/** Shared between customer and provider only after a request is accepted. */
export interface Contact {
  full_name: string;
  phone: string;
  email: string;
}
