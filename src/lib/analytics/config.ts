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

/** PostHog ingestion host. Defaults to the US cloud region. */
export const POSTHOG_HOST =
  process.env.NEXT_PUBLIC_POSTHOG_HOST ?? 'https://us.i.posthog.com';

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
