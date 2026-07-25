/**
 * Typed public-site event contract. No form value, contact detail, case text,
 * document metadata, named person, or internal record identifier is accepted.
 */

import posthog from 'posthog-js';
import { getAttribution, getLandingPage } from './attribution';
import { hasAcceptedAnalytics } from './consent';
import { isTrackableRoute } from './routes';

export type CtaLocation =
  | 'hero'
  | 'header'
  | 'footer'
  | 'contact_card'
  | 'contact_details'
  | 'closing_section'
  | 'unknown';

export type MessagingChannel = 'email';
export type FormId = 'public_inquiry' | 'public_consultation' | 'external_booking';
export type FailureReason =
  | 'validation'
  | 'rate_limited'
  | 'unavailable'
  | 'network'
  | 'rejected'
  | 'unknown';
export type CtaDestination = 'inquiry' | 'consultation' | 'phone' | 'email';

export const ANALYTICS_EVENTS = {
  outreachLandingViewed: 'outreach_landing_viewed',
  leadCtaClicked: 'lead_cta_clicked',
  phoneClicked: 'phone_clicked',
  messageClicked: 'message_clicked',
  inquiryStarted: 'inquiry_started',
  inquirySubmitted: 'inquiry_submitted',
  inquirySubmissionFailed: 'inquiry_submission_failed',
  consultationStarted: 'consultation_started',
  consultationSubmitted: 'consultation_submitted',
  consultationSubmissionFailed: 'consultation_submission_failed',
  bookingClicked: 'booking_clicked',
  bookingCompleted: 'booking_completed',
} as const;

export type AnalyticsEventName =
  (typeof ANALYTICS_EVENTS)[keyof typeof ANALYTICS_EVENTS];

interface BaseEventProperties {
  page_path?: string;
  landing_page?: string;
}

interface FormEventProperties extends BaseEventProperties {
  form_id: FormId;
}

export interface AnalyticsEventPropertyMap {
  outreach_landing_viewed: BaseEventProperties;
  lead_cta_clicked: BaseEventProperties & {
    cta_location: CtaLocation;
    destination: CtaDestination;
  };
  phone_clicked: BaseEventProperties & { cta_location: CtaLocation };
  message_clicked: BaseEventProperties & {
    cta_location: CtaLocation;
    channel: MessagingChannel;
  };
  inquiry_started: FormEventProperties;
  inquiry_submitted: FormEventProperties;
  inquiry_submission_failed: FormEventProperties & { reason: FailureReason };
  consultation_started: FormEventProperties;
  consultation_submitted: FormEventProperties;
  consultation_submission_failed: FormEventProperties & { reason: FailureReason };
  booking_clicked: BaseEventProperties & { cta_location: CtaLocation };
  booking_completed: FormEventProperties;
}

function currentPath(): string | undefined {
  return typeof window === 'undefined' ? undefined : window.location.pathname;
}

export function track<E extends AnalyticsEventName>(
  event: E,
  properties: AnalyticsEventPropertyMap[E],
): void {
  const pathname = currentPath();
  if (
    typeof window === 'undefined' ||
    !pathname ||
    !posthog.__loaded ||
    !hasAcceptedAnalytics() ||
    !isTrackableRoute(pathname)
  ) {
    return;
  }

  posthog.capture(event, {
    page_path: pathname,
    landing_page: getLandingPage(),
    ...properties,
    ...getAttribution(),
  });
}

export function trackOutreachLandingViewed(): void {
  track(ANALYTICS_EVENTS.outreachLandingViewed, {});
}

export function trackLeadCtaClicked(
  ctaLocation: CtaLocation,
  destination: CtaDestination,
): void {
  track(ANALYTICS_EVENTS.leadCtaClicked, {
    cta_location: ctaLocation,
    destination,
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

export function trackInquiryStarted(formId: FormId): void {
  track(ANALYTICS_EVENTS.inquiryStarted, { form_id: formId });
}

export function trackInquirySubmitted(formId: FormId): void {
  track(ANALYTICS_EVENTS.inquirySubmitted, { form_id: formId });
}

export function trackInquirySubmissionFailed(
  formId: FormId,
  reason: FailureReason,
): void {
  track(ANALYTICS_EVENTS.inquirySubmissionFailed, { form_id: formId, reason });
}

export function trackConsultationStarted(formId: FormId): void {
  track(ANALYTICS_EVENTS.consultationStarted, { form_id: formId });
}

export function trackConsultationSubmitted(formId: FormId): void {
  track(ANALYTICS_EVENTS.consultationSubmitted, { form_id: formId });
}

export function trackConsultationSubmissionFailed(
  formId: FormId,
  reason: FailureReason,
): void {
  track(ANALYTICS_EVENTS.consultationSubmissionFailed, { form_id: formId, reason });
}

export function trackBookingClicked(ctaLocation: CtaLocation): void {
  track(ANALYTICS_EVENTS.bookingClicked, { cta_location: ctaLocation });
}

export function trackBookingCompleted(): void {
  track(ANALYTICS_EVENTS.bookingCompleted, { form_id: 'external_booking' });
}
