import { z } from 'zod';

const phoneSchema = z
  .string()
  .trim()
  .max(40)
  .optional()
  .transform((value) => value || null);

const nullableOpaqueRef = z
  .string()
  .regex(/^[A-Za-z0-9_-]{1,64}$/)
  .nullable()
  .optional()
  .transform((value) => value ?? null);

const nullableUtm = z
  .string()
  .regex(/^[a-z0-9][a-z0-9._~-]{0,99}$/)
  .nullable()
  .optional()
  .transform((value) => value ?? null);

const nullableLandingPage = z
  .string()
  .max(200)
  .regex(/^\/[A-Za-z0-9/_-]*$/)
  .nullable()
  .optional()
  .transform((value) => value ?? null);

const analyticsAttributionFields = {
  analyticsOptIn: z.boolean().optional().default(false),
  outreachRef: nullableOpaqueRef,
  utmSource: nullableUtm,
  utmMedium: nullableUtm,
  utmCampaign: nullableUtm,
  utmContent: nullableUtm,
  utmTerm: nullableUtm,
  landingPage: nullableLandingPage,
};

function removeDeclinedAnalyticsAttribution<T extends {
  analyticsOptIn: boolean;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmContent: string | null;
  utmTerm: string | null;
  landingPage: string | null;
}>(value: T): T {
  if (value.analyticsOptIn) {
    return value;
  }

  return {
    ...value,
    utmSource: null,
    utmMedium: null,
    utmCampaign: null,
    utmContent: null,
    utmTerm: null,
    landingPage: null,
  };
}

export const inquirySchema = z
  .object({
    firmSlug: z.string().trim().min(2).max(80),
    fullName: z.string().trim().min(2).max(150),
    email: z.string().trim().email().max(254),
    phone: phoneSchema,
    preferredContact: z.enum(['email', 'phone']),
    subject: z.string().trim().min(3).max(200),
    message: z.string().trim().min(20).max(5000),
    consent: z.literal(true),
    website: z.string().max(200).optional().default(''),
    ...analyticsAttributionFields,
  })
  .superRefine((value, context) => {
    if (value.preferredContact === 'phone' && !value.phone) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'A telephone number is required when telephone is preferred.',
        path: ['phone'],
      });
    }
  })
  .transform(removeDeclinedAnalyticsAttribution);

export const consultationSchema = z
  .object({
    firmSlug: z.string().trim().min(2).max(80),
    fullName: z.string().trim().min(2).max(150),
    email: z.string().trim().email().max(254),
    phone: phoneSchema,
    requestedDate: z.string().date(),
    requestedTimeWindow: z.string().trim().min(2).max(80),
    consultationMode: z.enum(['office', 'video', 'phone']),
    notes: z
      .string()
      .trim()
      .max(2000)
      .optional()
      .transform((value) => value || null),
    consent: z.literal(true),
    website: z.string().max(200).optional().default(''),
    ...analyticsAttributionFields,
  })
  .transform(removeDeclinedAnalyticsAttribution);
