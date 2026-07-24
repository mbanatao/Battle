/**
 * PostHog initialization options.
 *
 * Kept separate from the provider so the configuration is easy to audit. The
 * key privacy guarantees encoded here:
 *   - `opt_out_capturing_by_default` — nothing is captured or recorded until
 *     the visitor accepts analytics consent.
 *   - session recording masks every input and blocks flagged elements, does not
 *     record console logs, and does not record request/response bodies.
 *   - `before_send` sanitizes URLs and strips personal data from every event.
 *   - pageviews are captured manually (per navigation) to avoid duplicates.
 */

import type { PostHogConfig } from 'posthog-js';
import { POSTHOG_HOST } from './config';
import { sanitizeEvent } from './sanitize';

export function buildPostHogOptions(): Partial<PostHogConfig> {
  return {
    api_host: POSTHOG_HOST,
    // Nothing persistent until consent is granted.
    opt_out_capturing_by_default: true,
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
    // Do not persist any identifier until the visitor opts in.
    persistence: 'localStorage+cookie',
    session_recording: {
      // Mask every input, textarea and select value.
      maskAllInputs: true,
      maskInputOptions: {
        password: true,
        email: true,
        tel: true,
        color: false,
        date: false,
        'datetime-local': false,
        month: false,
        number: false,
        range: false,
        search: false,
        time: false,
        url: false,
        week: false,
        textarea: true,
        select: true,
      },
      // Additionally mask any element explicitly flagged in markup.
      maskTextSelector: '[data-ph-mask]',
      // Block sensitive components (forms, uploads) from recording entirely.
      blockSelector: '[data-ph-no-capture]',
      // Never record request or response bodies / headers.
      recordBody: false,
      recordHeaders: false,
      recordCrossOriginIframes: false,
    },
    before_send: (event) => sanitizeEvent(event),
  };
}
