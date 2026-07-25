'use client';

import { Suspense, useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import posthog from 'posthog-js';
import {
  attributionSuperProperties,
  persistAnalyticsAttribution,
  rememberEntryAttribution,
  sanitizeUrl,
} from '@/lib/analytics/attribution';
import { useAnalyticsReady } from '@/lib/analytics/useAnalyticsReady';
import { isTrackableRoute } from '@/lib/analytics/routes';

/**
 * Captures a single, sanitized `$pageview` per client-side navigation, and the
 * initial pageview exactly once — but only after PostHog is initialized and
 * consent has been granted (`ready`). Because capture is gated on `ready`
 * rather than on PostHog's opt-out suppression, the first pageview fires once
 * whether consent was already present at mount or is granted later.
 *
 * PostHog is configured with `capture_pageview: false`, so this is the only
 * source of pageviews. Sensitive routes are additionally excluded here.
 */
function PostHogPageViewInner() {
  const ready = useAnalyticsReady();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (!ready || !posthog.__loaded || !pathname) {
      return;
    }

    if (!isTrackableRoute(pathname)) {
      return;
    }

    const query = searchParams?.toString();
    rememberEntryAttribution(searchParams, pathname);
    persistAnalyticsAttribution(searchParams, pathname);
    posthog.register(attributionSuperProperties());

    let url = `${window.location.origin}${pathname}`;
    if (query) {
      url += `?${query}`;
    }

    posthog.capture('$pageview', {
      $current_url: sanitizeUrl(url),
      page_path: pathname,
    });
  }, [ready, pathname, searchParams]);

  return null;
}

/** Suspense boundary required for `useSearchParams` during static rendering. */
export function PostHogPageView() {
  return (
    <Suspense fallback={null}>
      <PostHogPageViewInner />
    </Suspense>
  );
}
