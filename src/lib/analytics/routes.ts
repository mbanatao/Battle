/**
 * Centralized route-exclusion policy for analytics.
 *
 * Analytics and session replay must never run on authenticated, internal or
 * otherwise sensitive surfaces (attorney, secretary, admin, dashboard, portal,
 * login, client-record or case-management pages). The provider only mounts on
 * the public marketing layout, but this function is the authoritative,
 * defense-in-depth guard used before any capture so the exclusion list lives in
 * exactly one place.
 */

/**
 * Path prefixes that must never be tracked or recorded. Derived from the actual
 * App Router structure:
 *   - (auth)      -> /login, /login/mfa, /access-pending
 *   - (dashboard) -> /dashboard/** (attorney, secretary, admin, matters, cases)
 *   - (portal)    -> /portal/** (client records)
 *   - (portal-auth) & auth callback -> /portal/login, /auth/**
 *   - /api/**     -> server endpoints
 */
export const SENSITIVE_ROUTE_PREFIXES = [
  '/dashboard',
  '/portal',
  '/login',
  '/access-pending',
  '/auth',
  '/api',
] as const;

/** Normalize a raw pathname to a comparable, lowercase, slash-prefixed form. */
function normalizePath(pathname: string): string {
  if (!pathname) {
    return '/';
  }

  // Strip query/hash if a full or partial URL was passed in.
  const withoutQuery = pathname.split(/[?#]/)[0] ?? pathname;
  const lower = withoutQuery.toLowerCase();
  const prefixed = lower.startsWith('/') ? lower : `/${lower}`;

  // Collapse a trailing slash (but keep the root "/").
  if (prefixed.length > 1 && prefixed.endsWith('/')) {
    return prefixed.slice(0, -1);
  }

  return prefixed;
}

/**
 * True when a pathname belongs to an authenticated/internal/sensitive surface
 * that must be excluded from all analytics and session recording.
 */
export function isSensitiveRoute(pathname: string): boolean {
  const path = normalizePath(pathname);

  return SENSITIVE_ROUTE_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`),
  );
}

/** True when a pathname is safe to track (i.e. a public marketing route). */
export function isTrackableRoute(pathname: string): boolean {
  return !isSensitiveRoute(pathname);
}
