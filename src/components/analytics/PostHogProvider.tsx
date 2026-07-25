'use client';

/**
 * Client-side PostHog wiring for the public site.
 *
 * Tracking is OFF unless `NEXT_PUBLIC_POSTHOG_KEY` is set, so local/dev and any
 * environment without the key configured behaves exactly as before (no network,
 * no cookies, no provider). Ingestion is routed through the first-party
 * `/ingest` reverse proxy (see `next.config.ts`) so it is not blocked by
 * ad/tracker blockers and shares the site origin.
 *
 * Identity is assigned by outreach LINK, not by scraping form contents. See
 * `LeadTracker` below and `docs/analytics/OUTREACH_LINK_TRACKING.md`.
 */

import { Suspense, useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import posthog from 'posthog-js';
import { PostHogProvider as PHProvider, usePostHog } from 'posthog-js/react';

const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const INGEST_HOST = process.env.NEXT_PUBLIC_POSTHOG_INGEST_HOST ?? '/ingest';
const UI_HOST = process.env.NEXT_PUBLIC_POSTHOG_UI_HOST ?? 'https://us.posthog.com';

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  // No key configured -> render children untouched, zero tracking overhead.
  if (!POSTHOG_KEY) {
    return <>{children}</>;
  }

  return <ConfiguredPostHogProvider>{children}</ConfiguredPostHogProvider>;
}

function ConfiguredPostHogProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (posthog.__loaded) {
      return;
    }
    posthog.init(POSTHOG_KEY as string, {
      api_host: INGEST_HOST,
      ui_host: UI_HOST,
      // Only create person profiles once a visitor is identified (via their
      // outreach link). Keeps anonymous traffic cheap and unnamed.
      person_profiles: 'identified_only',
      // App Router pageviews are captured manually in RouteTracker.
      capture_pageview: false,
      capture_pageleave: true,
      autocapture: true,
      // Session replay masks user input by default. We keep that default so the
      // substance of an intake (someone's legal problem) is never sent to a
      // third party. Do not disable input masking on this site.
      persistence: 'localStorage+cookie',
    });
  }, []);

  return (
    <PHProvider client={posthog}>
      <Suspense fallback={null}>
        <RouteTracker />
      </Suspense>
      {children}
    </PHProvider>
  );
}

/**
 * Fires manual `$pageview` events on App Router navigation and performs
 * outreach-link identification.
 */
function RouteTracker() {
  const posthogClient = usePostHog();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Outreach-link identity: `?lead=<token>` (or legacy `?ref=`) ties this
  // browser — and its whole past/future clickstream — to the specific person
  // that link was minted for.
  useEffect(() => {
    if (!posthogClient) {
      return;
    }
    const token = searchParams.get('lead') ?? searchParams.get('ref');
    if (!token) {
      return;
    }

    const distinctId = `lead_${token}`;
    posthogClient.identify(distinctId, { lead_token: token });
    // Stick the token to every subsequent event, even after it leaves the URL.
    posthogClient.register({ lead_token: token });

    // Count the outreach landing once per session per token — this event drives
    // the `campaign_visitor` custom tag.
    const seenKey = `ph_outreach_seen_${token}`;
    if (typeof window !== 'undefined' && !window.sessionStorage.getItem(seenKey)) {
      posthogClient.capture('outreach_landing_viewed', {
        lead_token: token,
        landing_path: pathname,
      });
      window.sessionStorage.setItem(seenKey, '1');
    }
  }, [posthogClient, searchParams, pathname]);

  // Manual pageview for App Router (capture_pageview is disabled above).
  useEffect(() => {
    if (!posthogClient) {
      return;
    }
    let url = window.location.origin + pathname;
    const query = searchParams.toString();
    if (query) {
      url += `?${query}`;
    }
    posthogClient.capture('$pageview', { $current_url: url });
  }, [posthogClient, pathname, searchParams]);

  return null;
}
