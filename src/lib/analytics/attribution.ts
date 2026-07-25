/**
 * Outreach attribution: UTM + opaque `ref` parsing, URL sanitization, and
 * consent-gated first-touch / current-session persistence.
 *
 * Everything here is anonymous by construction. We only ever read, store and
 * forward the approved UTM fields and an opaque outreach reference. A person's
 * name, email or phone number is never accepted as a `ref` and never persisted.
 *
 * Persistence policy (privacy):
 *   - Analytics attribution (first-touch + session UTM/ref) is persisted ONLY
 *     after the visitor grants analytics consent. Before consent it is held in
 *     memory for the current page only.
 *   - The single documented exception is the opaque outreach `ref`, which is
 *     stored in `sessionStorage` before consent SOLELY so a consultation the
 *     visitor chooses to submit can be attributed to the outreach link that
 *     referred them. This is first-party business data written to the firm's
 *     own record on an explicit user action, is anonymous, is session-scoped,
 *     and is never sent to PostHog or any third party.
 */

import {
  APPROVED_QUERY_PARAMS,
  APPROVED_UTM_PARAMS,
  FIRST_TOUCH_STORAGE_KEY,
  LEAD_REF_STORAGE_KEY,
  OUTREACH_REF_PARAM,
  SESSION_ATTRIBUTION_STORAGE_KEY,
  type UtmParam,
} from './config';

export interface Attribution {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
  /** Opaque outreach reference. Never a name, email or phone number. */
  ref?: string;
}

/**
 * An opaque outreach reference: a short, URL-safe token. The character class
 * (letters, digits, `_`, `-`) structurally excludes emails (`@`, `.`) and
 * formatted phone numbers (`+`, spaces, parentheses), and the length cap keeps
 * it a reference rather than free text.
 */
const REF_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

/** Validate that a candidate `ref` is a safe, opaque token. */
export function isValidRef(value: unknown): value is string {
  return typeof value === 'string' && REF_PATTERN.test(value);
}

/** Trim and length-clamp a UTM value; returns undefined when empty. */
function normalizeUtmValue(value: string | null): string | undefined {
  if (!value) {
    return undefined;
  }

  const trimmed = value.trim().slice(0, 200);
  return trimmed.length > 0 ? trimmed : undefined;
}

/**
 * Parse approved attribution parameters out of a query string or
 * URLSearchParams. Unknown parameters are ignored. Invalid `ref` values are
 * dropped rather than trusted.
 */
export function parseAttribution(
  input: string | URLSearchParams | null | undefined,
): Attribution {
  if (!input) {
    return {};
  }

  const params =
    typeof input === 'string' ? new URLSearchParams(input) : input;
  const result: Attribution = {};

  for (const key of APPROVED_UTM_PARAMS) {
    const value = normalizeUtmValue(params.get(key));
    if (value) {
      result[key as UtmParam] = value;
    }
  }

  const ref = params.get(OUTREACH_REF_PARAM);
  if (isValidRef(ref)) {
    result.ref = ref;
  }

  return result;
}

/**
 * Remove every query parameter except the approved UTM fields and `ref`, and
 * drop the URL fragment entirely. Used both for captured `$current_url`/
 * `$referrer` values and anywhere else a URL is emitted to PostHog, so an
 * unexpected identifier appended to a link never reaches analytics.
 */
export function sanitizeUrl(rawUrl: string): string {
  if (typeof rawUrl !== 'string' || rawUrl.length === 0) {
    return rawUrl;
  }

  try {
    const url = new URL(rawUrl);
    const approved = new URLSearchParams();

    for (const key of APPROVED_QUERY_PARAMS) {
      const value = url.searchParams.get(key);
      if (value === null) {
        continue;
      }
      if (key === OUTREACH_REF_PARAM && !isValidRef(value)) {
        continue;
      }
      approved.set(key, value);
    }

    url.search = approved.toString();
    url.hash = '';
    return url.toString();
  } catch {
    // Not an absolute URL (e.g. a bare pathname). Sanitize any query manually.
    const [path, query] = rawUrl.split('?');
    if (!query) {
      return path.split('#')[0] ?? path;
    }

    const approved = parseAttribution(query.split('#')[0]);
    const search = new URLSearchParams();
    for (const key of APPROVED_QUERY_PARAMS) {
      const value = approved[key as keyof Attribution];
      if (value) {
        search.set(key, value);
      }
    }

    const serialized = search.toString();
    const base = path.split('#')[0] ?? path;
    return serialized ? `${base}?${serialized}` : base;
  }
}

function isEmpty(attribution: Attribution): boolean {
  return Object.keys(attribution).length === 0;
}

function readStored(storage: Storage, key: string): Attribution {
  try {
    const raw = storage.getItem(key);
    if (!raw) {
      return {};
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') {
      return {};
    }
    // Re-run through parseAttribution semantics to reject stale/invalid values.
    const search = new URLSearchParams();
    for (const [key2, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof value === 'string') {
        search.set(key2, value);
      }
    }
    return parseAttribution(search);
  } catch {
    return {};
  }
}

function writeStored(storage: Storage, key: string, value: Attribution): void {
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage may be unavailable (private mode / disabled). Fail silently.
  }
}

/**
 * In-memory attribution for the current page load. This holds UTM/ref values
 * so post-consent code can persist and forward them, WITHOUT writing analytics
 * attribution to storage before consent.
 */
let entryAttribution: Attribution = {};

/** Clear the in-memory entry attribution. Primarily for test isolation. */
export function resetEntryAttribution(): void {
  entryAttribution = {};
}

/**
 * Record attribution for the current page load. Safe to call before consent:
 *   - the full attribution is kept in memory only;
 *   - the opaque `ref` alone is persisted to sessionStorage for first-party
 *     consultation-lead attribution (see the module rationale above).
 *
 * No analytics UTM/ref values are written to storage here.
 */
export function rememberEntryAttribution(
  search: string | URLSearchParams | null | undefined,
): Attribution {
  const current = parseAttribution(search);
  entryAttribution = { ...entryAttribution, ...current };

  if (typeof window !== 'undefined' && current.ref) {
    try {
      window.sessionStorage.setItem(LEAD_REF_STORAGE_KEY, current.ref);
    } catch {
      // Ignore storage failures.
    }
  }

  return { ...entryAttribution };
}

/**
 * Persist analytics attribution. Call ONLY after analytics consent is granted.
 * First-touch values are written once (never overwritten); current-session
 * values are refreshed. Returns the merged view for super-property registration.
 */
export function persistAnalyticsAttribution(
  search: string | URLSearchParams | null | undefined,
): Attribution {
  const current = { ...entryAttribution, ...parseAttribution(search) };

  if (typeof window === 'undefined') {
    return current;
  }

  const firstTouch = readStored(window.localStorage, FIRST_TOUCH_STORAGE_KEY);
  if (isEmpty(firstTouch) && !isEmpty(current)) {
    writeStored(window.localStorage, FIRST_TOUCH_STORAGE_KEY, current);
  }

  if (!isEmpty(current)) {
    writeStored(window.sessionStorage, SESSION_ATTRIBUTION_STORAGE_KEY, current);
  }

  return { ...firstTouch, ...current };
}

/**
 * Read the merged attribution for event enrichment. Combines persisted
 * analytics stores (present only after consent) with the in-memory entry
 * attribution. Analytics events only fire after consent, so this always
 * reflects consented data at emit time.
 */
export function getAttribution(): Attribution {
  if (typeof window === 'undefined') {
    return { ...entryAttribution };
  }

  const firstTouch = readStored(window.localStorage, FIRST_TOUCH_STORAGE_KEY);
  const session = readStored(
    window.sessionStorage,
    SESSION_ATTRIBUTION_STORAGE_KEY,
  );

  return { ...firstTouch, ...entryAttribution, ...session };
}

/**
 * The current outreach reference for first-party consultation-lead attribution.
 * Prefers the in-memory value, then the pre-consent lead ref persisted for this
 * documented business purpose.
 */
export function getOutreachRef(): string | undefined {
  if (entryAttribution.ref) {
    return entryAttribution.ref;
  }

  if (typeof window !== 'undefined') {
    try {
      const stored = window.sessionStorage.getItem(LEAD_REF_STORAGE_KEY);
      if (isValidRef(stored)) {
        return stored;
      }
    } catch {
      // Ignore storage failures.
    }
  }

  return undefined;
}

/**
 * Build the flat, prefixed attribution properties registered as PostHog super
 * properties. First-touch values are kept distinct from current-session values
 * so funnels can attribute either way. Reads persisted (consented) stores plus
 * the in-memory entry attribution.
 */
export function attributionSuperProperties(): Record<string, string> {
  if (typeof window === 'undefined') {
    return {};
  }

  const firstTouch = readStored(window.localStorage, FIRST_TOUCH_STORAGE_KEY);
  const session = {
    ...entryAttribution,
    ...readStored(window.sessionStorage, SESSION_ATTRIBUTION_STORAGE_KEY),
  };

  const props: Record<string, string> = {};

  for (const [key, value] of Object.entries(session)) {
    if (value) {
      props[key] = value;
    }
  }
  for (const [key, value] of Object.entries(firstTouch)) {
    if (value) {
      props[`first_touch_${key}`] = value;
    }
  }

  return props;
}
