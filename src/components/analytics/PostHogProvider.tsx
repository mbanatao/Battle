'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import posthog from 'posthog-js';
import { PostHogProvider as PHProvider } from 'posthog-js/react';
import {
  attributionSuperProperties,
  clearAnalyticsAttribution,
  persistAnalyticsAttribution,
  rememberEntryAttribution,
} from '@/lib/analytics/attribution';
import {
  CONSENT_CHANGE_EVENT,
  isAnalyticsConfigured,
  POSTHOG_TOKEN,
} from '@/lib/analytics/config';
import { hasAcceptedAnalytics } from '@/lib/analytics/consent';
import { buildPostHogOptions } from '@/lib/analytics/posthog-options';
import { setAnalyticsReady } from '@/lib/analytics/ready';
import { isTrackableRoute } from '@/lib/analytics/routes';
import { AnalyticsConsentBanner } from './AnalyticsConsentBanner';
import { OutreachLandingTracker } from './OutreachLandingTracker';
import { PostHogPageView } from './PostHogPageView';

const PRIVACY_MODEL_KEY = 'ba.analytics.privacy_model';
const PRIVACY_MODEL_VERSION = 'anonymous-v2';
let initialized = false;

/**
 * Remove the legacy per-prospect PostHog identity once. The marker is local
 * configuration state, not an analytics identifier, and is safe before consent.
 */
function purgeLegacyPostHogIdentity(): void {
  try {
    if (window.localStorage.getItem(PRIVACY_MODEL_KEY) === PRIVACY_MODEL_VERSION) {
      return;
    }

    const prefix = `ph_${POSTHOG_TOKEN}`;
    for (let index = window.localStorage.length - 1; index >= 0; index -= 1) {
      const key = window.localStorage.key(index);
      if (key?.startsWith(prefix)) {
        window.localStorage.removeItem(key);
      }
    }
    for (let index = window.sessionStorage.length - 1; index >= 0; index -= 1) {
      const key = window.sessionStorage.key(index);
      if (key?.startsWith(prefix)) {
        window.sessionStorage.removeItem(key);
      }
    }

    for (const cookie of document.cookie.split(';')) {
      const name = cookie.split('=')[0]?.trim();
      if (name?.startsWith(prefix)) {
        document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax`;
      }
    }

    window.localStorage.setItem(PRIVACY_MODEL_KEY, PRIVACY_MODEL_VERSION);
  } catch {
    // Storage can be unavailable; opt-out and before_send remain the hard gates.
  }
}

/** PostHog is mounted only by the public route-group layout. */
export function PostHogProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const trackable = isTrackableRoute(pathname ?? '/');

  useEffect(() => {
    if (!isAnalyticsConfigured() || !trackable) {
      setAnalyticsReady(false);
      return;
    }

    rememberEntryAttribution(window.location.search, window.location.pathname);

    if (!initialized && !posthog.__loaded) {
      purgeLegacyPostHogIdentity();
      posthog.init(POSTHOG_TOKEN, buildPostHogOptions());
      initialized = true;
    } else if (posthog.__loaded) {
      posthog.set_config(buildPostHogOptions());
    }

    function applyConsent() {
      if (!posthog.__loaded) {
        return;
      }

      if (hasAcceptedAnalytics()) {
        posthog.opt_in_capturing();
        persistAnalyticsAttribution(
          window.location.search,
          window.location.pathname,
        );
        posthog.register(attributionSuperProperties());
        posthog.startSessionRecording();
        setAnalyticsReady(true);
        return;
      }

      posthog.stopSessionRecording();
      posthog.opt_out_capturing();
      for (const key of Object.keys(attributionSuperProperties())) {
        posthog.unregister(key);
      }
      clearAnalyticsAttribution();
      setAnalyticsReady(false);
    }

    applyConsent();
    window.addEventListener(CONSENT_CHANGE_EVENT, applyConsent);

    return () => {
      window.removeEventListener(CONSENT_CHANGE_EVENT, applyConsent);
      posthog.stopSessionRecording();
      setAnalyticsReady(false);
    };
  }, [trackable]);

  if (!isAnalyticsConfigured()) {
    return <>{children}</>;
  }

  return (
    <PHProvider client={posthog}>
      <PostHogPageView />
      <OutreachLandingTracker />
      {children}
      <AnalyticsConsentBanner />
    </PHProvider>
  );
}
