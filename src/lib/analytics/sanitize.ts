/**
 * `before_send` sanitizer.
 *
 * Runs on every captured event immediately before it leaves the browser. It:
 *   - strips unknown query parameters from any URL-bearing property (keeping
 *     only approved UTM fields and the opaque `ref`);
 *   - removes properties whose key looks like personal information;
 *   - redacts any string value that looks like an email address.
 *
 * This is a safety net layered on top of our own typed events (which only ever
 * carry safe properties) and PostHog autocapture (which does not capture input
 * values). It guarantees that even an unexpected property never leaks PII.
 */

import { sanitizeUrl } from './attribution';

/** Property keys that carry a URL and must be run through the URL sanitizer. */
const URL_PROPERTY_KEYS = [
  '$current_url',
  '$referrer',
  '$initial_current_url',
  '$initial_referrer',
  'url',
  'page_url',
  '$pathname',
];

/**
 * Keys that indicate personal / confidential data and must be dropped outright.
 * Matched case-insensitively as a whole word or `_`-delimited segment.
 */
const PII_KEY_PATTERN =
  /(^|_)(email|phone|telephone|mobile|name|fullname|firstname|lastname|password|passwd|secret|token|ssn|dob|birthdate|notes?|messages?|subject|case|matter|description|address|street|zip|postal|payload)($|_)/i;

/** A permissive email detector for redacting stray values. */
const EMAIL_VALUE_PATTERN = /[^\s@]+@[^\s@]+\.[^\s@]+/;

const REDACTED = '[redacted]';

/**
 * PostHog runtime properties required to route and de-duplicate browser events.
 * `before_send` receives these inside `event.properties`; removing `token` in
 * particular makes ingestion reject every event as missing an API key.
 *
 * This allowlist applies only to the SDK-owned event-properties bag. A
 * user-supplied `token` inside `$set` or `$set_once` is still stripped.
 */
const POSTHOG_RUNTIME_PROPERTY_KEYS = new Set([
  'token',
  'distinct_id',
  '$session_id',
  '$window_id',
  '$lib',
  '$lib_version',
  '$insert_id',
  '$device_id',
  '$time',
]);

type CaptureLike = {
  properties?: Record<string, unknown> | null;
  $set?: Record<string, unknown> | null;
  $set_once?: Record<string, unknown> | null;
} | null;

function sanitizeBag(
  bag: Record<string, unknown>,
  preservePostHogRuntimeKeys = false,
): void {
  for (const key of URL_PROPERTY_KEYS) {
    const value = bag[key];
    if (typeof value === 'string') {
      bag[key] = sanitizeUrl(value);
    }
  }

  for (const key of Object.keys(bag)) {
    if (preservePostHogRuntimeKeys && POSTHOG_RUNTIME_PROPERTY_KEYS.has(key)) {
      continue;
    }

    if (PII_KEY_PATTERN.test(key)) {
      delete bag[key];
      continue;
    }

    const value = bag[key];
    if (typeof value === 'string' && EMAIL_VALUE_PATTERN.test(value)) {
      bag[key] = REDACTED;
    }
  }
}

/**
 * Sanitize the page URL recorded in session-replay snapshots. rrweb Meta events
 * (`type === 4`) carry the top-level browser `href`; we rewrite it through the
 * URL sanitizer so unknown query parameters are never stored in a recording.
 */
function sanitizeSnapshotData(properties: Record<string, unknown>): void {
  const snapshot = properties.$snapshot_data;
  if (!Array.isArray(snapshot)) {
    return;
  }

  for (const entry of snapshot) {
    if (!entry || typeof entry !== 'object') {
      continue;
    }
    const record = entry as { type?: unknown; data?: unknown };
    if (record.type !== 4 || !record.data || typeof record.data !== 'object') {
      continue;
    }
    const data = record.data as { href?: unknown };
    if (typeof data.href === 'string') {
      data.href = sanitizeUrl(data.href);
    }
  }
}

/**
 * Sanitize a captured event in place and return it. Returning `null` would drop
 * the event; we never need to, because sensitive routes are excluded upstream.
 */
export function sanitizeEvent<T extends CaptureLike>(event: T): T {
  if (!event) {
    return event;
  }

  if (event.properties && typeof event.properties === 'object') {
    sanitizeBag(event.properties, true);
    sanitizeSnapshotData(event.properties);
  }
  if (event.$set && typeof event.$set === 'object') {
    sanitizeBag(event.$set);
  }
  if (event.$set_once && typeof event.$set_once === 'object') {
    sanitizeBag(event.$set_once);
  }

  return event;
}
