import { afterEach, describe, expect, it } from 'vitest';
import {
  persistAnalyticsAttribution,
  rememberEntryAttribution,
  resetEntryAttribution,
} from '@/lib/analytics/attribution';
import { getSubmissionAttribution } from '@/lib/analytics/submission';

afterEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  resetEntryAttribution();
});

describe('getSubmissionAttribution', () => {
  it('keeps only the first-party opaque ref when analytics is declined', () => {
    rememberEntryAttribution(
      'ref=SAFE_REF&utm_source=direct-outreach&utm_campaign=private-test',
      '/book',
    );

    expect(getSubmissionAttribution()).toEqual({
      analyticsOptIn: false,
      outreachRef: 'SAFE_REF',
      utmSource: null,
      utmMedium: null,
      utmCampaign: null,
      utmContent: null,
      utmTerm: null,
      landingPage: null,
    });
  });

  it('returns constrained campaign metadata after explicit acceptance', () => {
    window.localStorage.setItem('ba.analytics.consent', 'accepted');
    rememberEntryAttribution(
      'ref=SAFE_REF&utm_source=direct-outreach&utm_medium=outreach&utm_campaign=privacy-test',
      '/book',
    );
    persistAnalyticsAttribution(
      'ref=SAFE_REF&utm_source=direct-outreach&utm_medium=outreach&utm_campaign=privacy-test',
      '/book',
    );

    expect(getSubmissionAttribution()).toMatchObject({
      analyticsOptIn: true,
      outreachRef: 'SAFE_REF',
      utmSource: 'direct-outreach',
      utmMedium: 'outreach',
      utmCampaign: 'privacy-test',
      landingPage: '/book',
    });
  });
});
