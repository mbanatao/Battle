/**
 * Typed conversion-event dictionary and safe `track` helpers.
 *
 * Every event is enriched with the current anonymous attribution (UTM + ref)
 * and constrained to a small, explicit set of *safe* properties. Names, emails,
 * phone numbers, consultation text, case descriptions and uploaded files are
 * never passed here — the property types below simply do not allow them, and
 * the `before_send` sanitizer is a second line of defense.
 */

import posthog from 'posthog-js';
import { getAttribution } from './attribution';

/** Where on the page a call-to-action was located, for drop-off analysis. */
export type CtaLocation =
  | 'hero'
  | 'header'
  | 'footer'
  | 'contact_card'
  | 'contact_details'
  | 'closing_section'
  | 'unknown';

/** Contact channel behind a "message" call-to-action. */
export type MessagingChannel = 'email';

export const ANALYTICS_EVENTS = {
  outreachLandingViewed: 'outreach_landing_viewed',
  phoneClicked: 'phone_clicked',
  messageClicked: 'message_clicked',
  consultationStarted: 'consultation_started',
  consultationSubmitted: 'consultation_submitted',
  consultationSubmissionFailed: 'consultation_submission_failed',
  bookingClicked: 'booking_clicked',
  bookingCompleted: 'booking_completed',
} as const;

export type AnalyticsEventName =
  (typeof ANALYTICS_EVENTS)[keyof typeof ANALYTICS_EVENTS];

interface BaseEventProperties {
  /** Current path only, never including a query string. */
  page_path?: string;
  /** Landing page for this session (first path seen), path only. */
  landing_page?: string;
}

export interface AnalyticsEventPropertyMap {
  outreach_landing_viewed: BaseEventProperties;
  phone_clicked: BaseEventProperties & { cta_location: CtaLocation };
  message_clicked: BaseEventProperties & {
    cta_location: CtaLocation;
    channel: MessagingChannel;
  };
  consultation_started: BaseEventProperties & { form_id: string };
  consultation_submitted: BaseEventProperties & { form_id: string };
  consultation_submission_failed: BaseEventProperties & {
    form_id: string;
    /** A safe, non-PII reason code (e.g. an HTTP status or "network"). */
    reason?: string;
  };
  booking_clicked: BaseEventProperties & { cta_location: CtaLocation };
  booking_completed: BaseEventProperties & { booking_id?: string };
}

function currentPath(): string | undefined {
  if (typeof window === 'undefined') {
    return undefined;
  }
  return window.location.pathname;
}

/**
 * Low-level typed capture. Merges anonymous attribution into every event.
 * A no-op when PostHog has not initialized or the visitor has not opted in
 * (PostHog itself suppresses capture while opted out).
 */
export function track<E extends AnalyticsEventName>(
  event: E,
  properties: AnalyticsEventPropertyMap[E],
): void {
  if (typeof window === 'undefined' || !posthog.__loaded) {
    return;
  }

  const attribution = getAttribution();

  posthog.capture(event, {
    page_path: currentPath(),
    ...properties,
    ...attribution,
  });
}

/* -------------------------------------------------------------------------- */
/* Convenience helpers for each instrumented interface.                       */
/* -------------------------------------------------------------------------- */

export function trackOutreachLandingViewed(): void {
  track(ANALYTICS_EVENTS.outreachLandingViewed, {
    landing_page: currentPath(),
  });
}

export function trackPhoneClicked(ctaLocation: CtaLocation): void {
  track(ANALYTICS_EVENTS.phoneClicked, { cta_location: ctaLocation });
}

export function trackMessageClicked(
  ctaLocation: CtaLocation,
  channel: MessagingChannel = 'email',
): void {
  track(ANALYTICS_EVENTS.messageClicked, { cta_location: ctaLocation, channel });
}

export function trackConsultationStarted(formId: string): void {
  track(ANALYTICS_EVENTS.consultationStarted, { form_id: formId });
}

export function trackConsultationSubmitted(formId: string): void {
  track(ANALYTICS_EVENTS.consultationSubmitted, { form_id: formId });
}

export function trackConsultationSubmissionFailed(
  formId: string,
  reason?: string,
): void {
  track(ANALYTICS_EVENTS.consultationSubmissionFailed, {
    form_id: formId,
    reason,
  });
}

export function trackBookingClicked(ctaLocation: CtaLocation): void {
  track(ANALYTICS_EVENTS.bookingClicked, { cta_location: ctaLocation });
}

export function trackBookingCompleted(bookingId?: string): void {
  track(ANALYTICS_EVENTS.bookingCompleted, { booking_id: bookingId });
}
