'use client';

import { useEffect, useRef } from 'react';
import { getOutreachRef } from '@/lib/analytics/attribution';
import { trackOutreachLandingViewed } from '@/lib/analytics/events';
import { useAnalyticsReady } from '@/lib/analytics/useAnalyticsReady';

/**
 * Fires `outreach_landing_viewed` exactly once, after PostHog is initialized and
 * consent has been granted (`ready`). This is the entry step of the documented
 * conversion funnel. It carries only the landing path plus anonymous
 * attribution (merged in by `track`).
 *
 * Gating on `ready` (rather than firing on mount) guarantees the event is not
 * lost for a new visitor who accepts consent after the page has already
 * rendered, and that a returning opted-in visitor emits it once on entry.
 */
export function OutreachLandingTracker() {
  const ready = useAnalyticsReady();
  const fired = useRef(false);

  useEffect(() => {
    if (!ready || fired.current || !getOutreachRef()) {
      return;
    }
    fired.current = true;
    trackOutreachLandingViewed();
  }, [ready]);

  return null;
}
