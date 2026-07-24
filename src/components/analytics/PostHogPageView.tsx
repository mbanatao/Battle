'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import posthog from 'posthog-js';
import { sanitizeUrl } from '@/lib/analytics/attribution';
import { isTrackableRoute } from '@/lib/analytics/routes';

/**
 * Captures a single, sanitized `$pageview` per client-side navigation.
 *
 * PostHog is configured with `capture_pageview: false`, so this is the only
 * source of pageviews. Capture is a no-op while the visitor is opted out, so no
 * event is emitted until analytics consent is accepted. Sensitive routes are
 * additionally excluded here as defense-in-depth.
 */
export function PostHogPageView() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (!posthog.__loaded || !pathname) {
      return;
    }

    if (!isTrackableRoute(pathname)) {
      return;
    }

    let url = `${window.location.origin}${pathname}`;
    const query = searchParams?.toString();
    if (query) {
      url += `?${query}`;
    }

    posthog.capture('$pageview', {
      $current_url: sanitizeUrl(url),
      page_path: pathname,
    });
  }, [pathname, searchParams]);

  return null;
}
