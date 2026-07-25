'use client';

import { resetConsent } from '@/lib/analytics/consent';
import { isAnalyticsConfigured } from '@/lib/analytics/config';
import { cn } from '@/lib/utils';

/**
 * Reopens the analytics-consent notice so a visitor can change their choice.
 * Rendered in the footer and on the privacy page. Renders nothing when
 * analytics is not configured for the deployment.
 */
export function AnalyticsPreferencesButton({ className }: { className?: string }) {
  if (!isAnalyticsConfigured()) {
    return null;
  }

  return (
    <button type="button" onClick={() => resetConsent()} className={cn('text-left', className)}>
      Analytics preferences
    </button>
  );
}
