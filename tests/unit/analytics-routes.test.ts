import { describe, expect, it } from 'vitest';
import {
  isSensitiveRoute,
  isTrackableRoute,
  SENSITIVE_ROUTE_PREFIXES,
} from '@/lib/analytics/routes';

describe('analytics route exclusion', () => {
  const sensitive = [
    '/dashboard',
    '/dashboard/',
    '/dashboard/matters/123',
    '/dashboard/consultations',
    '/dashboard/intakes/abc/print',
    '/portal',
    '/portal/guide',
    '/portal/login',
    '/login',
    '/login/mfa',
    '/access-pending',
    '/auth/callback',
    '/api/public/consultations',
  ];

  const trackable = [
    '/',
    '/about',
    '/book',
    '/contact',
    '/inquiry',
    '/services',
    '/practice-areas',
    '/meet-the-team',
    '/privacy',
    '/disclaimer',
  ];

  it.each(sensitive)('excludes sensitive route %s', (path) => {
    expect(isSensitiveRoute(path)).toBe(true);
    expect(isTrackableRoute(path)).toBe(false);
  });

  it.each(trackable)('allows public route %s', (path) => {
    expect(isSensitiveRoute(path)).toBe(false);
    expect(isTrackableRoute(path)).toBe(true);
  });

  it('normalizes case, trailing slash and query strings', () => {
    expect(isSensitiveRoute('/Dashboard')).toBe(true);
    expect(isSensitiveRoute('/DASHBOARD/Matters')).toBe(true);
    expect(isSensitiveRoute('/dashboard?tab=1')).toBe(true);
    expect(isSensitiveRoute('/book?ref=7KQ2')).toBe(false);
  });

  it('does not treat a public route that merely starts with a similar word as sensitive', () => {
    // "/booking" must not match the "/book"-style logic; and a public page that
    // begins with letters shared by a prefix must not be excluded by accident.
    expect(isSensitiveRoute('/loginhelp')).toBe(false);
    expect(isSensitiveRoute('/portaled-services')).toBe(false);
  });

  it('exposes the sensitive prefix list as the single source of truth', () => {
    expect(SENSITIVE_ROUTE_PREFIXES).toContain('/dashboard');
    expect(SENSITIVE_ROUTE_PREFIXES).toContain('/portal');
    expect(SENSITIVE_ROUTE_PREFIXES).toContain('/api');
  });
});
