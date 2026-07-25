/**
 * Analytics-consent state.
 *
 * No persistent PostHog tracking or session recording starts until the visitor
 * explicitly accepts. The decision is remembered in localStorage; changing it
 * (from the footer or privacy page) dispatches a DOM event the provider listens
 * for so tracking starts/stops immediately without a reload.
 */

import { CONSENT_CHANGE_EVENT, CONSENT_STORAGE_KEY } from './config';

export type ConsentDecision = 'accepted' | 'declined';
export type ConsentState = ConsentDecision | 'unknown';

/** Read the stored consent decision, or `unknown` when none has been made. */
export function getConsent(): ConsentState {
  if (typeof window === 'undefined') {
    return 'unknown';
  }

  try {
    const value = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (value === 'accepted' || value === 'declined') {
      return value;
    }
  } catch {
    // localStorage unavailable — treat as no decision yet.
  }

  return 'unknown';
}

export function hasAcceptedAnalytics(): boolean {
  return getConsent() === 'accepted';
}

/** Persist a decision and notify listeners in the same tab. */
export function setConsent(decision: ConsentDecision): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, decision);
  } catch {
    // Ignore storage failures; the in-memory event still fires.
  }

  window.dispatchEvent(
    new CustomEvent<ConsentDecision>(CONSENT_CHANGE_EVENT, { detail: decision }),
  );
}

/**
 * Clear the stored decision so the consent notice is shown again. Used by the
 * "Analytics preferences" control on the footer and privacy page.
 */
export function resetConsent(): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.removeItem(CONSENT_STORAGE_KEY);
  } catch {
    // Ignore storage failures.
  }

  window.dispatchEvent(
    new CustomEvent<'unknown'>(CONSENT_CHANGE_EVENT, { detail: 'unknown' }),
  );
}
