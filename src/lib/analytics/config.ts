/**
 * Central configuration for privacy-safe public-site analytics.
 *
 * Only a PostHog public project token may be exposed to the browser. Personal
 * API keys and Supabase service credentials must never be added here.
 */

/** Support both the existing production name and the preferred explicit alias. */
export const POSTHOG_TOKEN =
  process.env.NEXT_PUBLIC_POSTHOG_KEY ??
  process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN ??
  '';

/** US projects default to the first-party proxy, including malformed copied UI URLs. */
export const DEFAULT_POSTHOG_HOST = '/ingest';
export const DEFAULT_POSTHOG_UI_HOST = 'https://us.posthog.com';

/**
 * Accept a first-party path such as `/ingest`, normalize PostHog regional hosts,
 * and reject copied dashboard/replay URLs or insecure remote hosts.
 */
export function normalizePostHogHost(value: string | undefined): string {
  const configured = value?.trim();
  if (!configured) {
    return DEFAULT_POSTHOG_HOST;
  }

  if (/^\/[A-Za-z0-9/_-]*$/.test(configured)) {
    return configured.replace(/\/$/, '') || '/ingest';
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

    url.search = '';
    url.hash = '';
    return url.toString().replace(/\/$/, '');
  } catch {
    return DEFAULT_POSTHOG_HOST;
  }
}

export function normalizePostHogUiHost(value: string | undefined): string {
  const configured = value?.trim();
  if (!configured) {
    return DEFAULT_POSTHOG_UI_HOST;
  }

  try {
    const url = new URL(configured);
    if (url.protocol !== 'https:') {
      return DEFAULT_POSTHOG_UI_HOST;
    }
    if (url.hostname === 'eu.posthog.com' || url.hostname === 'eu.i.posthog.com') {
      return 'https://eu.posthog.com';
    }
    if (url.hostname === 'us.posthog.com' || url.hostname === 'us.i.posthog.com') {
      return DEFAULT_POSTHOG_UI_HOST;
    }
    return DEFAULT_POSTHOG_UI_HOST;
  } catch {
    return DEFAULT_POSTHOG_UI_HOST;
  }
}

export const POSTHOG_HOST = normalizePostHogHost(
  process.env.NEXT_PUBLIC_POSTHOG_INGEST_HOST ??
    process.env.NEXT_PUBLIC_POSTHOG_HOST,
);

export const POSTHOG_UI_HOST = normalizePostHogUiHost(
  process.env.NEXT_PUBLIC_POSTHOG_UI_HOST,
);

export function isAnalyticsConfigured(): boolean {
  return POSTHOG_TOKEN.trim().length > 0;
}

export const APPROVED_UTM_PARAMS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
] as const;

export const OUTREACH_REF_PARAM = 'ref';
export const LEGACY_OUTREACH_REF_PARAM = 'lead';

/** Legacy `lead` is accepted on entry but is rewritten to `ref` before capture. */
export const APPROVED_QUERY_PARAMS = [
  ...APPROVED_UTM_PARAMS,
  OUTREACH_REF_PARAM,
] as const;

export type UtmParam = (typeof APPROVED_UTM_PARAMS)[number];

export const CONSENT_STORAGE_KEY = 'ba.analytics.consent';
export const FIRST_TOUCH_STORAGE_KEY = 'ba.analytics.first_touch';
export const SESSION_ATTRIBUTION_STORAGE_KEY = 'ba.analytics.session';
export const SESSION_LANDING_PAGE_STORAGE_KEY = 'ba.analytics.landing_page';

/**
 * The one pre-consent exception: an opaque, session-scoped outreach reference
 * used only when the visitor deliberately submits a first-party office form.
 */
export const LEAD_REF_STORAGE_KEY = 'ba.lead.ref';

export const CONSENT_CHANGE_EVENT = 'ba:analytics-consent-change';
