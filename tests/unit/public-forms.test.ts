import { describe, expect, it } from 'vitest';
import { consultationSchema, inquirySchema } from '@/lib/validation/public-forms';

const validInquiry = {
  firmSlug: 'batalla-associates',
  fullName: '  Synthetic Client  ',
  email: 'client@example.test',
  phone: '',
  preferredContact: 'email' as const,
  subject: 'Synthetic legal inquiry',
  message: 'This is a fictional inquiry used only for automated testing.',
  consent: true as const,
  website: '',
};

describe('public form validation', () => {
  it('normalizes a valid inquiry without inventing authorization data', () => {
    const result = inquirySchema.parse(validInquiry);

    expect(result.fullName).toBe('Synthetic Client');
    expect(result.phone).toBeNull();
    expect(result.firmSlug).toBe('batalla-associates');
  });

  it('defaults optional analytics to declined', () => {
    const result = inquirySchema.parse(validInquiry);
    expect(result.analyticsOptIn).toBe(false);
    expect(result.utmCampaign).toBeNull();
  });

  it('drops campaign metadata when analytics is declined', () => {
    const result = inquirySchema.parse({
      ...validInquiry,
      analyticsOptIn: false,
      outreachRef: 'SAFE_REF',
      utmSource: 'direct-outreach',
      utmCampaign: 'privacy-test',
      landingPage: '/inquiry',
    });

    expect(result.outreachRef).toBe('SAFE_REF');
    expect(result.utmSource).toBeNull();
    expect(result.utmCampaign).toBeNull();
    expect(result.landingPage).toBeNull();
  });

  it('accepts only constrained campaign metadata with analytics consent', () => {
    const accepted = inquirySchema.safeParse({
      ...validInquiry,
      analyticsOptIn: true,
      outreachRef: 'SAFE_REF',
      utmSource: 'direct-outreach',
      utmCampaign: 'privacy-test',
      landingPage: '/inquiry',
    });
    const rejected = inquirySchema.safeParse({
      ...validInquiry,
      analyticsOptIn: true,
      utmCampaign: 'Synthetic Client Name',
    });

    expect(accepted.success).toBe(true);
    expect(rejected.success).toBe(false);
  });

  it('rejects an inquiry without explicit consent', () => {
    const result = inquirySchema.safeParse({ ...validInquiry, consent: false });

    expect(result.success).toBe(false);
  });

  it('requires a telephone number when telephone is the preferred contact method', () => {
    const result = inquirySchema.safeParse({
      ...validInquiry,
      preferredContact: 'phone',
      phone: '',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path[0] === 'phone')).toBe(true);
    }
  });

  it('rejects consultation dates that are not ISO calendar dates', () => {
    const result = consultationSchema.safeParse({
      firmSlug: 'batalla-associates',
      fullName: 'Synthetic Client',
      email: 'client@example.test',
      phone: '',
      requestedDate: '15/07/2026',
      requestedTimeWindow: 'Morning',
      consultationMode: 'office',
      notes: '',
      consent: true,
      website: '',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path[0] === 'requestedDate')).toBe(true);
    }
  });
});
