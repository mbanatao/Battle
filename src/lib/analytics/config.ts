/**
 * Central configuration for the PostHog analytics integration.
 *
 * Only the *public* project token is ever used client-side. A PostHog personal
 * API key must never appear in this codebase or in the browser bundle.
 *
 * The office site collects legal and client information elsewhere, so analytics
 * is deliberately conservative: it runs only on public marketing routes, never
 * captures form contents, and is gated behind explicit visitor consent.
 */

/** Public project token. `NEXT_PUBLIC_` so it is readable in the browser. */
export const POSTHOG_TOKEN = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN ?? '';

/** Canonical PostHog US ingestion host. Dashboard and replay URLs cannot receive events. */
export const DEFAULT_POSTHOG_HOST = 'https://us.i.posthog.com';

/**
 * Normalize a configured host before it reaches the browser SDK.
 *
 * A common setup error is copying a PostHog dashboard or replay URL into
 * `NEXT_PUBLIC_POSTHOG_HOST`. Those URLs load remote configuration assets but
 * cannot ingest events. Convert regional dashboard hosts to their matching
 * ingestion hosts while preserving valid HTTPS reverse-proxy URLs.
 */
export function normalizePostHogHost(value: string | undefined): string {
  const configured = value?.trim();
  if (!configured) {
    return DEFAULT_POSTHOG_HOST;
  }

  try {
    const url = new URL(configured);
    if (url.protocol !== 'https:') {
      return DEFAULT_POSTHOG_HOST;
    }

    if (url.hostname === 'us.posthog.com' || url.hostname === 'us.i.posthog.com') {
      return DEFAULT_POSTHOG_HOST;
    }

    if (url.hostname === 'eu.posthog.com' || url.hostname === 'eu.i.posthog.com') {
      return 'https://eu.i.posthog.com';
    }

    // Preserve a valid self-hosted or reverse-proxy path, but never retain
    // query strings or fragments from a copied browser URL.
    url.search = '';
    url.hash = '';
    return url.toString().replace(/\/$/, '');
  } catch {
    return DEFAULT_POSTHOG_HOST;
  }
}

/** PostHog ingestion host, normalized defensively for client-side use. */
export const POSTHOG_HOST = normalizePostHogHost(
  process.env.NEXT_PUBLIC_POSTHOG_HOST,
);

/** Analytics is only active when a project token has been configured. */
export function isAnalyticsConfigured(): boolean {
  return POSTHOG_TOKEN.trim().length > 0;
}

/**
 * The only query-string parameters we ever retain on a captured URL. Everything
 * else is stripped by the URL sanitizer so we never accidentally persist a
 * personal identifier that was appended to a link.
 */
export const APPROVED_UTM_PARAMS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
] as const;

/** Opaque outreach reference parameter for individually tracked links. */
export const OUTREACH_REF_PARAM = 'ref';

/** All query parameters allowed to survive URL sanitization. */
export const APPROVED_QUERY_PARAMS = [
  ...APPROVED_UTM_PARAMS,
  OUTREACH_REF_PARAM,
] as const;

export type UtmParam = (typeof APPROVED_UTM_PARAMS)[number];

/** localStorage key recording the visitor's analytics-consent decision. */
export const CONSENT_STORAGE_KEY = 'ba.analytics.consent';

/** localStorage key holding first-touch attribution (anonymous UTM + ref). */
export const FIRST_TOUCH_STORAGE_KEY = 'ba.analytics.first_touch';

/** sessionStorage key holding current-session attribution. */
export const SESSION_ATTRIBUTION_STORAGE_KEY = 'ba.analytics.session';

/**
 * sessionStorage key holding ONLY the opaque outreach `ref` for first-party
 * consultation-lead attribution. This is the single value permitted to persist
 * before analytics consent — see `attribution.ts` for the documented rationale.
 */
export const LEAD_REF_STORAGE_KEY = 'ba.lead.ref';

/** Custom DOM event dispatched whenever the consent decision changes. */
export const CONSENT_CHANGE_EVENT = 'ba:analytics-consent-change';
