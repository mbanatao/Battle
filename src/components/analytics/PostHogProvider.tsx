'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import posthog from 'posthog-js';
import { PostHogProvider as PHProvider } from 'posthog-js/react';
import {
  attributionSuperProperties,
  persistAnalyticsAttribution,
  rememberEntryAttribution,
} from '@/lib/analytics/attribution';
import { CONSENT_CHANGE_EVENT, isAnalyticsConfigured } from '@/lib/analytics/config';
import { hasAcceptedAnalytics } from '@/lib/analytics/consent';
import { setAnalyticsReady } from '@/lib/analytics/ready';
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
 * Initialization/consent ordering: PostHog starts opted out
 * (`opt_out_capturing_by_default`). The provider only marks analytics "ready"
 * once PostHog is loaded AND consent is granted. The initial `$pageview` and
 * `outreach_landing_viewed` events are gated on that ready signal, so they fire
 * exactly once — for a new visitor the moment they accept, and for a returning
 * opted-in visitor as soon as the provider mounts.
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

    // Record attribution for this load. Before consent this only keeps the
    // values in memory (plus the opaque lead ref); nothing analytics-related is
    // persisted until consent is granted below.
    rememberEntryAttribution(window.location.search);

    function applyConsent() {
      if (!posthog.__loaded) {
        return;
      }

      if (hasAcceptedAnalytics()) {
        posthog.opt_in_capturing();
        // Persist first-touch/session attribution now that consent exists.
        persistAnalyticsAttribution(window.location.search);
        posthog.register(attributionSuperProperties());
        // Signal readiness; PostHogPageView / OutreachLandingTracker emit the
        // initial events exactly once off this transition.
        setAnalyticsReady(true);
      } else {
        posthog.opt_out_capturing();
        setAnalyticsReady(false);
      }
    }

    applyConsent();

    window.addEventListener(CONSENT_CHANGE_EVENT, applyConsent);
    return () => {
      window.removeEventListener(CONSENT_CHANGE_EVENT, applyConsent);
    };
  }, [trackable]);

  if (!isAnalyticsConfigured()) {
    return <>{children}</>;
  }

  return (
    <PHProvider client={posthog}>
      <PostHogPageView />
      {children}
      <AnalyticsConsentBanner />
    </PHProvider>
  );
}
