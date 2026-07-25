'use client';

import { useEffect } from 'react';
import {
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
  const holder = anchor.closest('[data-cta-location]');
  const value = holder?.getAttribute('data-cta-location');
  if (value && (KNOWN_LOCATIONS as readonly string[]).includes(value)) {
    return value as CtaLocation;
  }
  return 'unknown';
}

/**
 * Delegated tracking for the office's contact call-to-actions.
 *
 * A single capture-phase listener records `phone_clicked` for `tel:` links and
 * `message_clicked` for `mailto:` links anywhere in the public site, so every
 * contact CTA is instrumented without wrapping each anchor. Only the CTA
 * location (never a number or address) is sent; the firm's published contact
 * details are read from markup for routing only.
 */
export function ContactLinkTracker() {
  useEffect(() => {
    function onClick(event: MouseEvent) {
      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }

      const anchor = target.closest('a[href]');
      if (!anchor) {
        return;
      }

      const href = anchor.getAttribute('href') ?? '';
      const location = resolveLocation(anchor);

      if (href.startsWith('tel:')) {
        trackPhoneClicked(location);
      } else if (href.startsWith('mailto:')) {
        trackMessageClicked(location, 'email');
      }
    }

    document.addEventListener('click', onClick, { capture: true });
    return () => document.removeEventListener('click', onClick, { capture: true });
  }, []);

  return null;
}
