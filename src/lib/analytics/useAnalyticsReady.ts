'use client';

import { useSyncExternalStore } from 'react';
import {
  getAnalyticsReadySnapshot,
  getAnalyticsReadyServerSnapshot,
  subscribeAnalyticsReady,
} from './ready';

/**
 * Subscribe to the analytics-ready signal (PostHog initialized AND consent
 * granted). Used to fire the initial pageview and landing-view events exactly
 * once, after both conditions hold.
 */
export function useAnalyticsReady(): boolean {
  return useSyncExternalStore(
    subscribeAnalyticsReady,
    getAnalyticsReadySnapshot,
    getAnalyticsReadyServerSnapshot,
  );
}
