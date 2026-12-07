import type { UserRole } from '../types';

export function normalizeRole(rawRole?: string | null): UserRole {
  if (!rawRole) return 'CUSTOMER';
  const normalized = rawRole.trim().toUpperCase().replace(/^ROLE_/, '');
  return normalized === 'ADMIN' ? 'ADMIN' : 'CUSTOMER';
}

export function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const json = atob(padded);
    const parsed: unknown = JSON.parse(json);
    if (parsed && typeof parsed === 'object') {
      return parsed as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

export function isTokenExpired(token: string, nowMs: number = Date.now()): boolean {
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.exp !== 'number') {
    return false;
  }
  return payload.exp * 1000 <= nowMs;
}

export function getDefaultRouteForRole(role: UserRole): string {
  return role === 'ADMIN' ? '/admin' : '/my-bookings';
}
