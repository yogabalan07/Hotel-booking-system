import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeRole, isTokenExpired, getDefaultRouteForRole } from './authHelpers';

function buildFakeJwt(payload: Record<string, unknown>): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${header}.${body}.signature`;
}

test('normalizeRole handles Spring Security ROLE_ prefixes cleanly', () => {
  assert.equal(normalizeRole('ROLE_ADMIN'), 'ADMIN');
  assert.equal(normalizeRole('admin'), 'ADMIN');
  assert.equal(normalizeRole('ROLE_CUSTOMER'), 'CUSTOMER');
  assert.equal(normalizeRole('USER'), 'CUSTOMER');
  assert.equal(normalizeRole(null), 'CUSTOMER');
});

test('isTokenExpired detects expired vs valid JWT exp claims', () => {
  const nowSec = 1_700_000_000;
  const expiredToken = buildFakeJwt({ sub: 'user@example.com', exp: nowSec - 60 });
  const validToken = buildFakeJwt({ sub: 'user@example.com', exp: nowSec + 3600 });

  assert.equal(isTokenExpired(expiredToken, nowSec * 1000), true);
  assert.equal(isTokenExpired(validToken, nowSec * 1000), false);
});

test('getDefaultRouteForRole routes ADMIN and CUSTOMER appropriately', () => {
  assert.equal(getDefaultRouteForRole('ADMIN'), '/admin');
  assert.equal(getDefaultRouteForRole('CUSTOMER'), '/my-bookings');
});
