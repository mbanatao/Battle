'use client';

import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { useAnalyticsReady } from '@/lib/analytics/useAnalyticsReady';

/**
 * Keeps the existing Vercel page/performance telemetry behind the same explicit
 * consent decision and public-route boundary as PostHog.
 */
export function PublicTelemetry() {
  const ready = useAnalyticsReady();

  if (!ready) {
    return null;
  }

  return (
    <>
      <Analytics />
      <SpeedInsights />
    </>
  );
}
