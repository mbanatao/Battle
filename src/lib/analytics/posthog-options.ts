/** Privacy-auditable PostHog browser configuration for public pages only. */

import type { CapturedNetworkRequest, PostHogConfig } from 'posthog-js';
import { sanitizeUrl } from './attribution';
import { POSTHOG_HOST, POSTHOG_UI_HOST } from './config';
import { isTrackableRoute } from './routes';
import { sanitizeEvent } from './sanitize';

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

function maskNetworkRequest(
  request: CapturedNetworkRequest,
): CapturedNetworkRequest | null | undefined {
  if (!request || typeof request.name !== 'string') {
    return request;
  }

  const sanitizedName = sanitizeUrl(request.name);
  if (sanitizedName.includes('/api/public/')) {
    return null;
  }

  return {
    ...request,
    name: sanitizedName,
    requestHeaders: undefined,
    requestBody: undefined,
    responseHeaders: undefined,
    responseBody: undefined,
  };
}

export function buildPostHogOptions(): Partial<PostHogConfig> {
  return {
    api_host: POSTHOG_HOST,
    ui_host: POSTHOG_UI_HOST,
    defaults: '2026-06-25',
    person_profiles: 'never',
    disableDeviceModel: true,
    disable_capture_url_hashes: true,
    mask_all_text: true,
    mask_all_element_attributes: true,
    mask_personal_data_properties: true,
    custom_personal_data_properties: [
      'email',
      'phone',
      'name',
      'lead',
      'token',
      'subject',
      'message',
      'notes',
    ],
    opt_out_capturing_by_default: true,
    opt_out_persistence_by_default: true,
    opt_out_capturing_persistence_type: 'localStorage',
    persistence: 'localStorage+cookie',
    secure_cookie: true,
    cross_subdomain_cookie: false,
    capture_pageview: false,
    capture_pageleave: true,
    autocapture: true,
    rageclick: {
      content_ignorelist: true,
      ignore_text_selection: true,
    },
    capture_dead_clicks: {
      css_selector_ignorelist: ['.ph-no-capture', '[data-ph-no-capture]'],
      capture_dead_swipes: true,
    },
    capture_heatmaps: true,
    capture_exceptions: true,
    capture_performance: {
      web_vitals: true,
      network_timing: true,
    },
    enable_recording_console_log: false,
    // The provider explicitly starts replay only after consent.
    disable_session_recording: true,
    session_recording: {
      sampleRate: 1,
      maskAllInputs: true,
      maskInputOptions: MASK_ALL_INPUT_TYPES,
      maskTextSelector: '*',
      blockSelector: '.ph-no-capture, [data-ph-no-capture]',
      recordBody: false,
      recordHeaders: false,
      streamNetworkBody: false,
      recordCrossOriginIframes: false,
      collectFonts: false,
      captureCanvas: { recordCanvas: false },
      slimDOMOptions: 'all',
      strictMinimumDuration: true,
      maskCapturedNetworkRequestFn: maskNetworkRequest,
    },
    before_send: (event) => {
      if (
        typeof window !== 'undefined' &&
        !isTrackableRoute(window.location.pathname)
      ) {
        return null;
      }

      const sanitized = sanitizeEvent(event);
      if (sanitized?.properties) {
        // Disable location enrichment for every browser event. The project-level
        // IP-discard setting remains a separate defense-in-depth control.
        sanitized.properties.$geoip_disable = true;
      }
      return sanitized;
    },
  };
}
