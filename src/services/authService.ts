import { apiClient } from './apiClient';
import type { AuthResponse, LoginRequest, RegisterRequest, User } from '../types';
import { decodeJwtPayload, normalizeRole } from '../utils/authHelpers';

export interface NormalizedAuthResult {
  token: string;
  user: User;
}

function normalizeAuthPayload(data: AuthResponse, fallbackEmail?: string): NormalizedAuthResult {
  const token = data.token || data.accessToken || '';
  if (!token) {
    throw new Error('Authentication succeeded without a valid access token.');
  }

  const jwtClaims = decodeJwtPayload(token);
  const rawUser = data.user;

  const email =
    rawUser?.email ||
    data.email ||
    (typeof jwtClaims?.sub === 'string' ? jwtClaims.sub : fallbackEmail) ||
    '';

  const name =
    rawUser?.name ||
    data.name ||
    (typeof jwtClaims?.name === 'string' ? jwtClaims.name : email.split('@')[0] || 'Guest');

  const rawRole =
    rawUser?.role ||
    data.role ||
    (typeof jwtClaims?.role === 'string' ? jwtClaims.role : undefined);

  const id = rawUser?.id ?? data.id ?? (typeof jwtClaims?.id === 'string' || typeof jwtClaims?.id === 'number' ? jwtClaims.id : email);

  return {
    token,
    user: {
      id,
      name,
      email,
      role: normalizeRole(rawRole),
      createdAt: rawUser?.createdAt,
    },
  };
}

export const authService = {
  async login(credentials: LoginRequest): Promise<NormalizedAuthResult> {
    const response = await apiClient.post<AuthResponse>('/auth/login', credentials);
    return normalizeAuthPayload(response.data, credentials.email);
  },

  async register(payload: RegisterRequest): Promise<NormalizedAuthResult | { registeredOnly: true; message?: string }> {
    const response = await apiClient.post<AuthResponse & { message?: string }>(
      '/auth/register',
      payload
    );
    if (response.data?.token || response.data?.accessToken) {
      return normalizeAuthPayload(response.data, payload.email);
    }
    return {
      registeredOnly: true,
      message: response.data?.message || 'Account created successfully. Please sign in.',
    };
  },
};
