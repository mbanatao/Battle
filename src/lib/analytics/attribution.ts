/**
 * Anonymous campaign attribution for public pages.
 *
 * UTM values and an opaque outreach reference are held in memory until consent.
 * The only pre-consent persistence is the opaque `ref` in sessionStorage so a
 * visitor's deliberate first-party form submission can retain its source.
 */

import {
  APPROVED_QUERY_PARAMS,
  APPROVED_UTM_PARAMS,
  FIRST_TOUCH_STORAGE_KEY,
  LEAD_REF_STORAGE_KEY,
  LEGACY_OUTREACH_REF_PARAM,
  OUTREACH_REF_PARAM,
  SESSION_ATTRIBUTION_STORAGE_KEY,
  SESSION_LANDING_PAGE_STORAGE_KEY,
  type UtmParam,
} from './config';

export interface Attribution {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
  /** Opaque campaign/outreach code. Never use a name, email or telephone number. */
  ref?: string;
}

const REF_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const UTM_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._~-]{0,99}$/;
const SAFE_PATH_PATTERN = /^\/[A-Za-z0-9/_-]*$/;

export function isValidRef(value: unknown): value is string {
  return typeof value === 'string' && REF_PATTERN.test(value);
}

export function normalizeUtmValue(value: string | null): string | undefined {
  if (!value) {
    return undefined;
  }

  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9._~-]/g, '')
    .slice(0, 100);

  return UTM_PATTERN.test(normalized) ? normalized : undefined;
}

export function normalizeLandingPage(value: string | null | undefined): string | undefined {
  if (!value) {
    return undefined;
  }

  const pathname = value.split(/[?#]/)[0]?.slice(0, 200);
  return pathname && SAFE_PATH_PATTERN.test(pathname) ? pathname : undefined;
}

export function parseAttribution(
  input: string | URLSearchParams | null | undefined,
): Attribution {
  if (!input) {
    return {};
  }

  const params = typeof input === 'string' ? new URLSearchParams(input) : input;
  const result: Attribution = {};

  for (const key of APPROVED_UTM_PARAMS) {
    const value = normalizeUtmValue(params.get(key));
    if (value) {
      result[key as UtmParam] = value;
    }
  }

  const ref = params.get(OUTREACH_REF_PARAM) ?? params.get(LEGACY_OUTREACH_REF_PARAM);
  if (isValidRef(ref)) {
    result.ref = ref;
  }

  return result;
}

function appendAttribution(search: URLSearchParams, attribution: Attribution): void {
  for (const key of APPROVED_QUERY_PARAMS) {
    const value = attribution[key as keyof Attribution];
    if (value) {
      search.set(key, value);
    }
  }
}

/** Strip fragments, unknown parameters, invalid values, and the legacy `lead` key. */
export function sanitizeUrl(rawUrl: string): string {
  if (!rawUrl) {
    return rawUrl;
  }

  try {
    const url = new URL(rawUrl);
    const approved = new URLSearchParams();
    appendAttribution(approved, parseAttribution(url.searchParams));
    url.search = approved.toString();
    url.hash = '';
    return url.toString();
  } catch {
    const [pathAndQuery] = rawUrl.split('#');
    const [path, query] = (pathAndQuery ?? rawUrl).split('?');
    const approved = new URLSearchParams();
    appendAttribution(approved, parseAttribution(query));
    const serialized = approved.toString();
    return serialized ? `${path}?${serialized}` : path;
  }
}

function isEmpty(attribution: Attribution): boolean {
  return Object.keys(attribution).length === 0;
}

function readStored(storage: Storage, key: string): Attribution {
  try {
    const raw = storage.getItem(key);
    const parsed = raw ? (JSON.parse(raw) as unknown) : null;
    if (!parsed || typeof parsed !== 'object') {
      return {};
    }

    const search = new URLSearchParams();
    for (const [storedKey, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof value === 'string') {
        search.set(storedKey, value);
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
    // Storage can be unavailable in private browsing. Analytics remains optional.
  }
}

let entryAttribution: Attribution = {};
let entryLandingPage: string | undefined;

export function resetEntryAttribution(): void {
  entryAttribution = {};
  entryLandingPage = undefined;
}

export function rememberEntryAttribution(
  search: string | URLSearchParams | null | undefined,
  pathname?: string,
): Attribution {
  const current = parseAttribution(search);
  entryAttribution = { ...entryAttribution, ...current };
  entryLandingPage ??= normalizeLandingPage(pathname);

  if (typeof window !== 'undefined' && current.ref) {
    try {
      window.sessionStorage.setItem(LEAD_REF_STORAGE_KEY, current.ref);
    } catch {
      // The first-party fallback is best-effort.
    }
  }

  return { ...entryAttribution };
}

/** Persist first-touch/session attribution only after analytics consent. */
export function persistAnalyticsAttribution(
  search: string | URLSearchParams | null | undefined,
  pathname?: string,
): Attribution {
  const current = { ...entryAttribution, ...parseAttribution(search) };
  entryLandingPage ??= normalizeLandingPage(pathname);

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
  if (entryLandingPage) {
    try {
      window.sessionStorage.setItem(SESSION_LANDING_PAGE_STORAGE_KEY, entryLandingPage);
    } catch {
      // Best-effort only.
    }
  }

  return { ...firstTouch, ...current };
}

export function getAttribution(): Attribution {
  if (typeof window === 'undefined') {
    return { ...entryAttribution };
  }

  return {
    ...readStored(window.localStorage, FIRST_TOUCH_STORAGE_KEY),
    ...entryAttribution,
    ...readStored(window.sessionStorage, SESSION_ATTRIBUTION_STORAGE_KEY),
  };
}

export function getOutreachRef(): string | undefined {
  if (entryAttribution.ref) {
    return entryAttribution.ref;
  }

  if (typeof window !== 'undefined') {
    try {
      const stored = window.sessionStorage.getItem(LEAD_REF_STORAGE_KEY);
      return isValidRef(stored) ? stored : undefined;
    } catch {
      return undefined;
    }
  }

  return undefined;
}

export function getLandingPage(): string | undefined {
  if (entryLandingPage) {
    return entryLandingPage;
  }

  if (typeof window !== 'undefined') {
    try {
      return normalizeLandingPage(
        window.sessionStorage.getItem(SESSION_LANDING_PAGE_STORAGE_KEY),
      );
    } catch {
      return undefined;
    }
  }

  return undefined;
}

/** Remove analytics persistence when consent is withdrawn; keep the business-only ref. */
export function clearAnalyticsAttribution(): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.removeItem(FIRST_TOUCH_STORAGE_KEY);
    window.sessionStorage.removeItem(SESSION_ATTRIBUTION_STORAGE_KEY);
    window.sessionStorage.removeItem(SESSION_LANDING_PAGE_STORAGE_KEY);
  } catch {
    // Best-effort only.
  }
}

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

  const landingPage = getLandingPage();
  if (landingPage) {
    props.landing_page = landingPage;
  }

  return props;
}
