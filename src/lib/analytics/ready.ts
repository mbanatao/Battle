/**
 * Analytics-ready signal.
 *
 * "Ready" means PostHog has initialized **and** the visitor has granted
 * analytics consent (opted in). The initial `$pageview` and
 * `outreach_landing_viewed` events are gated on this so they fire exactly once,
 * after initialization and consent — for both a new visitor who accepts and a
 * returning, already-opted-in visitor.
 *
 * Implemented as a tiny external store so components can subscribe with
 * `useSyncExternalStore` without a synchronous setState-in-effect.
 */

let ready = false;
const listeners = new Set<() => void>();

/** Set by the provider after applying consent. Notifies subscribers on change. */
export function setAnalyticsReady(value: boolean): void {
  if (ready === value) {
    return;
  }
  ready = value;
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeAnalyticsReady(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

export function getAnalyticsReadySnapshot(): boolean {
  return ready;
}

/** Server render always reports not-ready so nothing captures during SSR. */
export function getAnalyticsReadyServerSnapshot(): boolean {
  return false;
}
