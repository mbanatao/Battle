import { z } from 'zod';

const phoneSchema = z
  .string()
  .trim()
  .max(40)
  .optional()
  .transform((value) => value || null);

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
  })
  .superRefine((value, context) => {
    if (value.preferredContact === 'phone' && !value.phone) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'A telephone number is required when telephone is preferred.',
        path: ['phone'],
      });
    }
  });

/**
 * Opaque outreach reference for individually tracked links. Anonymous by
 * construction: the character class excludes email/phone formats and the length
 * is capped. Never a person's name, email or telephone number.
 */
const outreachRefSchema = z.preprocess((value) => {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return /^[A-Za-z0-9_-]{1,64}$/.test(trimmed) ? trimmed : null;
}, z.string().nullable());

export const consultationSchema = z.object({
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
  // Optional anonymous attribution token; unknown/invalid values are dropped.
  outreachRef: outreachRefSchema,
});
