'use client';

import { useEffect, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import {
  capturePublicEvent,
  getApprovedAttribution,
  initializePublicAnalytics,
  isSensitivePath,
  normalizePublicPath,
} from '@/lib/analytics/public';

export function PublicAnalyticsProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    initializePublicAnalytics();
  }, []);

  useEffect(() => {
    const safePath = normalizePublicPath(pathname);
    if (isSensitivePath(safePath)) return;

    capturePublicEvent('public_page_viewed', {
      path: safePath,
      ...getApprovedAttribution(),
    });
  }, [pathname]);

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const trackedElement = target.closest<HTMLElement>('[data-ph-cta]');
      if (!trackedElement) return;

      capturePublicEvent('public_cta_clicked', {
        cta: trackedElement.dataset.phCta,
        placement: trackedElement.dataset.phPlacement,
      });
    }

    document.addEventListener('click', handleClick, { capture: true });
    return () => document.removeEventListener('click', handleClick, { capture: true });
  }, []);

  return children;
}
