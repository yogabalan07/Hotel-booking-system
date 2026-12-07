export type UserRole = 'CUSTOMER' | 'ADMIN';

export interface User {
  id: number | string;
  name: string;
  email: string;
  role: UserRole;
  createdAt?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  accessToken?: string;
  user?: {
    id: number | string;
    name: string;
    email: string;
    role: string;
    createdAt?: string;
  };
  id?: number | string;
  name?: string;
  email?: string;
  role?: string;
}
