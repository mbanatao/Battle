'use client';

import { Suspense, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import posthog from 'posthog-js';
import { PostHogProvider as PHProvider } from 'posthog-js/react';
import {
  attributionSuperProperties,
  captureAttribution,
  sanitizeUrl,
} from '@/lib/analytics/attribution';
import { CONSENT_CHANGE_EVENT, isAnalyticsConfigured } from '@/lib/analytics/config';
import { hasAcceptedAnalytics } from '@/lib/analytics/consent';
import { isTrackableRoute } from '@/lib/analytics/routes';
import { buildPostHogOptions } from '@/lib/analytics/posthog-options';
import { AnalyticsConsentBanner } from './AnalyticsConsentBanner';
import { PostHogPageView } from './PostHogPageView';

let initialized = false;

/**
 * Initializes PostHog once and keeps capture gated behind analytics consent.
 *
 * This provider is mounted **only** in the public marketing layout, so PostHog
 * never loads on authenticated dashboard, portal, admin or auth routes. The
 * `isTrackableRoute` guard is an additional safety net.
 *
 * PostHog is initialized with `opt_out_capturing_by_default`, so nothing is
 * captured or recorded until the visitor accepts the consent notice. Accepting
 * or declining later takes effect immediately without a reload.
 */
export function PostHogProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const trackable = isTrackableRoute(pathname ?? '/');

  useEffect(() => {
    if (!isAnalyticsConfigured() || !trackable) {
      return;
    }

    if (!initialized && !posthog.__loaded) {
      posthog.init(
        process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN ?? '',
        buildPostHogOptions(),
      );
      initialized = true;
    }

    // Record anonymous attribution for this load (safe before consent).
    captureAttribution(window.location.search);

    function applyConsent(catchUp: boolean) {
      if (!posthog.__loaded) {
        return;
      }

      if (hasAcceptedAnalytics()) {
        posthog.opt_in_capturing();
        posthog.register(attributionSuperProperties());

        if (catchUp) {
          // The initial pageview effect was suppressed while opted out; emit it
          // now that consent has just been granted.
          posthog.capture('$pageview', {
            $current_url: sanitizeUrl(window.location.href),
            page_path: window.location.pathname,
          });
        }
      } else {
        posthog.opt_out_capturing();
      }
    }

    // Initial application does not emit a catch-up pageview; PostHogPageView
    // handles the first pageview to avoid a duplicate.
    applyConsent(false);

    function onConsentChange() {
      applyConsent(true);
    }

    window.addEventListener(CONSENT_CHANGE_EVENT, onConsentChange);
    return () => {
      window.removeEventListener(CONSENT_CHANGE_EVENT, onConsentChange);
    };
  }, [trackable]);

  if (!isAnalyticsConfigured()) {
    return <>{children}</>;
  }

  return (
    <PHProvider client={posthog}>
      <Suspense fallback={null}>
        <PostHogPageView />
      </Suspense>
      {children}
      <AnalyticsConsentBanner />
    </PHProvider>
  );
}
