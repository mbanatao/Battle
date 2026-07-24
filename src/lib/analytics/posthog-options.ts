/**
 * PostHog initialization options.
 *
 * Kept separate from the provider so the configuration is easy to audit. The
 * key privacy guarantees encoded here:
 *   - `opt_out_capturing_by_default` + `opt_out_persistence_by_default` —
 *     nothing is captured, recorded OR persisted until the visitor accepts
 *     analytics consent.
 *   - session recording masks every input type and all page text, blocks
 *     flagged elements (the consultation/inquiry forms), records no console
 *     logs and no request/response bodies or headers, and sanitizes captured
 *     network request URLs.
 *   - `before_send` sanitizes URLs (including replay page URLs on `$snapshot`
 *     events) and strips personal data from every event.
 *   - pageviews are captured manually (per navigation) to avoid duplicates.
 */

import type { CapturedNetworkRequest, PostHogConfig } from 'posthog-js';
import { POSTHOG_HOST } from './config';
import { sanitizeUrl } from './attribution';
import { sanitizeEvent } from './sanitize';

/** Mask every maskable input type in session replay (belt-and-braces with maskAllInputs). */
const MASK_ALL_INPUT_TYPES = {
  color: true,
  date: true,
  'datetime-local': true,
  email: true,
  month: true,
  number: true,
  range: true,
  search: true,
  tel: true,
  text: true,
  time: true,
  url: true,
  week: true,
  textarea: true,
  select: true,
  password: true,
} as const;

/** Sanitize the URL of every captured network request in session replay. */
function maskNetworkRequest(
  request: CapturedNetworkRequest,
): CapturedNetworkRequest | null | undefined {
  if (request && typeof request.name === 'string') {
    return { ...request, name: sanitizeUrl(request.name) };
  }
  return request;
}

export function buildPostHogOptions(): Partial<PostHogConfig> {
  return {
    api_host: POSTHOG_HOST,
    // Nothing captured until consent is granted.
    opt_out_capturing_by_default: true,
    // Nothing persisted (cookies / localStorage identifiers) until consent.
    opt_out_persistence_by_default: true,
    // Manual pageviews (see PostHogProvider) so client-side navigation does not
    // double-count and every pageview carries a sanitized URL.
    capture_pageview: false,
    capture_pageleave: true,
    autocapture: true,
    capture_heatmaps: true,
    capture_performance: {
      web_vitals: true,
      network_timing: true,
    },
    // Do not record the browser console.
    enable_recording_console_log: false,
    // Persistence mode used only once the visitor opts in.
    persistence: 'localStorage+cookie',
    session_recording: {
      // Mask every input, textarea and select value...
      maskAllInputs: true,
      // ...and every specific input type explicitly.
      maskInputOptions: MASK_ALL_INPUT_TYPES,
      // Mask ALL page text by default (the pinned SDK has no per-element
      // unmask allowlist, so this is the privacy-maximal choice). Public
      // marketing copy is non-sensitive, so no useful signal is lost.
      maskTextSelector: '*',
      // Block sensitive components (the consultation/inquiry forms) from
      // recording entirely.
      blockSelector: '[data-ph-no-capture]',
      // Never record request or response bodies / headers.
      recordBody: false,
      recordHeaders: false,
      recordCrossOriginIframes: false,
      // Strip unknown query parameters from captured network request URLs.
      maskCapturedNetworkRequestFn: maskNetworkRequest,
    },
    before_send: (event) => sanitizeEvent(event),
  };
}
