import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const capture = vi.fn();

vi.mock('posthog-js', () => ({
  default: {
    __loaded: true,
    capture: (...args: unknown[]) => capture(...args),
  },
}));

import {
  ANALYTICS_EVENTS,
  trackConsultationStarted,
  trackConsultationSubmitted,
  trackConsultationSubmissionFailed,
  trackInquiryStarted,
  trackInquirySubmitted,
  trackMessageClicked,
  trackOutreachLandingViewed,
  trackPhoneClicked,
} from '@/lib/analytics/events';
import { rememberEntryAttribution, resetEntryAttribution } from '@/lib/analytics/attribution';

/** Keys that must never appear on any analytics event. */
const FORBIDDEN_KEY = /email|phone|name|notes?|message|subject|case|password|address/i;

function assertNoPii(properties: Record<string, unknown>) {
  for (const [key, value] of Object.entries(properties)) {
    expect(key, `key ${key} looks like PII`).not.toMatch(FORBIDDEN_KEY);
    if (typeof value === 'string') {
      expect(value, `value of ${key} contains an email`).not.toContain('@');
    }
  }
}

beforeEach(() => {
  window.localStorage.setItem('ba.analytics.consent', 'accepted');
});

afterEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  resetEntryAttribution();
  capture.mockReset();
});

describe('typed analytics events', () => {
  it('emits phone_clicked with only safe properties', () => {
    trackPhoneClicked('hero');
    expect(capture).toHaveBeenCalledTimes(1);
    const [event, properties] = capture.mock.calls[0] as [string, Record<string, unknown>];
    expect(event).toBe(ANALYTICS_EVENTS.phoneClicked);
    expect(properties.cta_location).toBe('hero');
    expect(properties).toHaveProperty('page_path');
    assertNoPii(properties);
  });

  it('emits message_clicked with the messaging channel', () => {
    trackMessageClicked('contact_details', 'email');
    const [event, properties] = capture.mock.calls[0] as [string, Record<string, unknown>];
    expect(event).toBe(ANALYTICS_EVENTS.messageClicked);
    expect(properties.channel).toBe('email');
    expect(properties.cta_location).toBe('contact_details');
    assertNoPii(properties);
  });

  it('merges anonymous attribution into conversion events', () => {
    rememberEntryAttribution('utm_source=messenger&utm_campaign=outreach&ref=7KQ2');
    trackConsultationSubmitted('public_consultation');
    const [event, properties] = capture.mock.calls[0] as [string, Record<string, unknown>];
    expect(event).toBe(ANALYTICS_EVENTS.consultationSubmitted);
    expect(properties.form_id).toBe('public_consultation');
    expect(properties.utm_source).toBe('messenger');
    expect(properties.utm_campaign).toBe('outreach');
    expect(properties.ref).toBe('7KQ2');
    assertNoPii(properties);
  });

  it('emits consultation_started and a safe failure reason', () => {
    trackConsultationStarted('public_consultation');
    trackConsultationSubmissionFailed('public_consultation', 'network');
    const started = capture.mock.calls[0] as [string, Record<string, unknown>];
    const failed = capture.mock.calls[1] as [string, Record<string, unknown>];
    expect(started[0]).toBe(ANALYTICS_EVENTS.consultationStarted);
    expect(failed[0]).toBe(ANALYTICS_EVENTS.consultationSubmissionFailed);
    expect(failed[1].reason).toBe('network');
    assertNoPii(started[1]);
    assertNoPii(failed[1]);
  });

  it('emits inquiry funnel events without form values', () => {
    trackInquiryStarted('public_inquiry');
    trackInquirySubmitted('public_inquiry');
    expect(capture.mock.calls[0]?.[0]).toBe(ANALYTICS_EVENTS.inquiryStarted);
    expect(capture.mock.calls[1]?.[0]).toBe(ANALYTICS_EVENTS.inquirySubmitted);
    assertNoPii(capture.mock.calls[0]?.[1] as Record<string, unknown>);
    assertNoPii(capture.mock.calls[1]?.[1] as Record<string, unknown>);
  });

  it('emits the outreach landing view', () => {
    trackOutreachLandingViewed();
    const [event, properties] = capture.mock.calls[0] as [string, Record<string, unknown>];
    expect(event).toBe(ANALYTICS_EVENTS.outreachLandingViewed);
    expect(properties).toHaveProperty('landing_page');
    assertNoPii(properties);
  });
});
