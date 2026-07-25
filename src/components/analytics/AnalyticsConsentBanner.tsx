'use client';

import { useSyncExternalStore } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { CONSENT_CHANGE_EVENT } from '@/lib/analytics/config';
import { getConsent, setConsent } from '@/lib/analytics/consent';

/**
 * Subscribe to consent changes via the external-store pattern so the notice
 * shows/hides without a synchronous setState-in-effect. The notice is only
 * visible while no decision has been made.
 */
function subscribe(onChange: () => void) {
  window.addEventListener(CONSENT_CHANGE_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(CONSENT_CHANGE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

/**
 * Professional, unobtrusive analytics-consent notice.
 *
 * Persistent analytics and session recording do not start until the visitor
 * chooses "Accept". Declining is remembered so the notice is not shown again.
 * The decision can be changed later from the footer or privacy page, which
 * re-shows this notice via the consent-change event.
 */
export function AnalyticsConsentBanner() {
  const visible = useSyncExternalStore(
    subscribe,
    () => getConsent() === 'unknown',
    () => false, // Server render: never show until the client knows the decision.
  );

  if (!visible) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label="Analytics consent"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80"
    >
      <div className="container flex flex-col gap-4 py-5 md:flex-row md:items-center md:justify-between">
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">
          We use privacy-conscious analytics to understand how visitors reach this
          website and improve it. No form contents, names, emails, telephone
          numbers or case details are ever collected. See our{' '}
          <Link href="/privacy" className="font-medium text-foreground underline-offset-4 hover:underline">
            Privacy Notice
          </Link>
          . You can change this choice at any time.
        </p>
        <div className="flex shrink-0 gap-3">
          <Button
            variant="outline"
            className="h-10 rounded-none border-secondary/60"
            onClick={() => setConsent('declined')}
          >
            Decline
          </Button>
          <Button
            className="h-10 rounded-none"
            onClick={() => setConsent('accepted')}
          >
            Accept analytics
          </Button>
        </div>
      </div>
    </div>
  );
}
