'use client';

import { useEffect, useRef } from 'react';
import { trackOutreachLandingViewed } from '@/lib/analytics/events';

/**
 * Fires `outreach_landing_viewed` once when the outreach landing page mounts.
 * This is the entry step of the documented conversion funnel. It carries only
 * the landing path plus anonymous attribution (merged in by `track`).
 */
export function OutreachLandingTracker() {
  const fired = useRef(false);

  useEffect(() => {
    if (fired.current) {
      return;
    }
    fired.current = true;
    trackOutreachLandingViewed();
  }, []);

  return null;
}
