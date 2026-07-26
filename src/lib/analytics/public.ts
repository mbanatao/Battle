import posthog, { type Properties } from 'posthog-js';

export type PublicAnalyticsEvent =
  | 'public_page_viewed'
  | 'public_cta_clicked'
  | 'consultation_request_started'
  | 'consultation_request_submitted'
  | 'consultation_request_succeeded'
  | 'consultation_request_failed';

type SafeAnalyticsProperties = Record<string, boolean | number | string | undefined>;

let initialized = false;

const SENSITIVE_PATH_PREFIXES = ['/auth', '/dashboard', '/login', '/portal'];
const ALLOWED_UTM_KEYS = ['utm_campaign', 'utm_content', 'utm_medium', 'utm_source', 'utm_term'] as const;

function stripUrlDetails(value: unknown): unknown {
  if (typeof value !== 'string') return value;

  try {
    const parsed = new URL(value, typeof window === 'undefined' ? 'https://battletested.vercel.app' : window.location.origin);
    return `${parsed.origin}${parsed.pathname}`;
  } catch {
    return value.split('?')[0]?.split('#')[0] ?? value;
  }
}

function sanitizeProperties(properties: Properties): Properties {
  const sanitized: Properties = { ...properties };

  for (const key of ['$current_url', '$referrer']) {
    if (key in sanitized) sanitized[key] = stripUrlDetails(sanitized[key]);
  }

  for (const key of [
    'email',
    'fullName',
    'full_name',
    'message',
    'name',
    'notes',
    'phone',
    'telephone',
  ]) {
    delete sanitized[key];
  }

  delete sanitized.$set;
  delete sanitized.$set_once;

  return sanitized;
}

export function isSensitivePath(pathname: string): boolean {
  return SENSITIVE_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function normalizePublicPath(pathname: string): string {
  const withoutQuery = pathname.split('?')[0]?.split('#')[0] ?? '/';
  return withoutQuery.startsWith('/') ? withoutQuery : `/${withoutQuery}`;
}

export function initializePublicAnalytics(): boolean {
  if (initialized || typeof window === 'undefined') return initialized;

  const token = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!token) return false;

  posthog.init(token, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST ?? 'https://us.i.posthog.com',
    defaults: '2026-05-30',
    cookieless_mode: 'on_reject',
    person_profiles: 'identified_only',
    autocapture: false,
    capture_pageview: false,
    capture_pageleave: false,
    capture_exceptions: true,
    capture_performance: true,
    sanitize_properties: sanitizeProperties,
    session_recording: {
      blockSelector: '[data-ph-no-capture]',
      collectFonts: false,
      maskAllInputs: true,
      recordCanvas: false,
    },
    loaded: () => {
      initialized = true;
    },
  });

  initialized = true;
  return true;
}

export function capturePublicEvent(
  event: PublicAnalyticsEvent,
  properties: SafeAnalyticsProperties = {},
): void {
  if (typeof window === 'undefined') return;
  if (!initialized && !initializePublicAnalytics()) return;

  const pathname = normalizePublicPath(window.location.pathname);
  if (isSensitivePath(pathname)) return;

  const safeProperties = Object.fromEntries(
    Object.entries({ ...properties, path: properties.path ?? pathname }).filter(
      ([, value]) => value !== undefined,
    ),
  );

  posthog.capture(event, safeProperties);
}

export function getApprovedAttribution(): SafeAnalyticsProperties {
  if (typeof window === 'undefined') return {};

  const search = new URLSearchParams(window.location.search);
  return Object.fromEntries(
    ALLOWED_UTM_KEYS.flatMap((key) => {
      const rawValue = search.get(key)?.trim();
      if (!rawValue) return [];
      return [[key, rawValue.slice(0, 120)]];
    }),
  );
}
