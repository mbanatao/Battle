'use client';

import { useEffect } from 'react';
import {
  trackLeadCtaClicked,
  trackMessageClicked,
  trackPhoneClicked,
  type CtaLocation,
} from '@/lib/analytics/events';

const KNOWN_LOCATIONS: readonly CtaLocation[] = [
  'hero',
  'header',
  'footer',
  'contact_card',
  'contact_details',
  'closing_section',
  'unknown',
];

function resolveLocation(anchor: Element): CtaLocation {
  const value = anchor.closest('[data-cta-location]')?.getAttribute('data-cta-location');
  return value && (KNOWN_LOCATIONS as readonly string[]).includes(value)
    ? (value as CtaLocation)
    : 'unknown';
}

/** Delegated, value-free tracking for public high-intent links. */
export function ContactLinkTracker() {
  useEffect(() => {
    function onClick(event: MouseEvent) {
      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }

      const anchor = target.closest('a[href]');
      if (!anchor || anchor.closest('[data-ph-no-capture]')) {
        return;
      }

      const href = anchor.getAttribute('href') ?? '';
      const location = resolveLocation(anchor);

      if (href.startsWith('tel:')) {
        trackPhoneClicked(location);
        trackLeadCtaClicked(location, 'phone');
        return;
      }
      if (href.startsWith('mailto:')) {
        trackMessageClicked(location, 'email');
        trackLeadCtaClicked(location, 'email');
        return;
      }

      try {
        const url = new URL(href, window.location.origin);
        if (url.origin !== window.location.origin) {
          return;
        }
        if (url.pathname === '/book') {
          trackLeadCtaClicked(location, 'consultation');
        } else if (url.pathname === '/inquiry' || url.pathname === '/contact') {
          trackLeadCtaClicked(location, 'inquiry');
        }
      } catch {
        // Ignore malformed links; never send the raw value to analytics.
      }
    }

    document.addEventListener('click', onClick, { capture: true });
    return () => document.removeEventListener('click', onClick, { capture: true });
  }, []);

  return null;
}
