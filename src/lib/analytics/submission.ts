import {
  getAttribution,
  getLandingPage,
  getOutreachRef,
} from './attribution';
import { hasAcceptedAnalytics } from './consent';

/**
 * The only analytics metadata allowed to accompany a first-party form.
 * Form values are never copied into this object.
 */
export interface SubmissionAttribution {
  analyticsOptIn: boolean;
  outreachRef: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmContent: string | null;
  utmTerm: string | null;
  landingPage: string | null;
}

export function getSubmissionAttribution(): SubmissionAttribution {
  const analyticsOptIn = hasAcceptedAnalytics();
  const attribution = analyticsOptIn ? getAttribution() : {};

  return {
    analyticsOptIn,
    // The session-scoped opaque ref has a documented first-party purpose even
    // when optional third-party analytics was declined.
    outreachRef: getOutreachRef() ?? null,
    utmSource: attribution.utm_source ?? null,
    utmMedium: attribution.utm_medium ?? null,
    utmCampaign: attribution.utm_campaign ?? null,
    utmContent: attribution.utm_content ?? null,
    utmTerm: attribution.utm_term ?? null,
    landingPage: analyticsOptIn ? (getLandingPage() ?? null) : null,
  };
}
