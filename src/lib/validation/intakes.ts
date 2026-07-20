import { z } from 'zod';

export const intakeUrgencyValues = ['routine', 'time_sensitive', 'urgent'] as const;

const optionalEmailSchema = z
  .string()
  .trim()
  .max(254, 'Email must be 254 characters or fewer.')
  .refine(
    (value) => value.length === 0 || z.string().email().safeParse(value).success,
    'Enter a valid email address or leave it blank.',
  );

export const intakePartySchema = z
  .object({
    contactType: z.enum(['person', 'organization']),
    displayName: z
      .string()
      .trim()
      .min(2, 'Party name must be at least 2 characters.')
      .max(240, 'Party name must be 240 characters or fewer.'),
    email: optionalEmailSchema,
    phone: z.string().trim().max(40, 'Phone must be 40 characters or fewer.'),
    alias: z
      .string()
      .trim()
      .max(240, 'Alias must be 240 characters or fewer.')
      .refine(
        (value) => value.length === 0 || value.length >= 2,
        'Alias must be at least 2 characters or left blank.',
      ),
    proposedRole: z
      .string()
      .trim()
      .min(2, 'Party role must be at least 2 characters.')
      .max(100, 'Party role must be 100 characters or fewer.'),
    isAdverse: z.boolean(),
    relationshipNote: z
      .string()
      .trim()
      .max(1000, 'Relationship note must be 1,000 characters or fewer.'),
  })
  .strict();

export const createIntakeSchema = z
  .object({
    inquiryId: z.string().uuid('Inquiry identifier is invalid.'),
    idempotencyKey: z.string().uuid('Retry identifier is invalid.'),
    summary: z
      .string()
      .trim()
      .min(20, 'Matter summary must be at least 20 characters.')
      .max(5000, 'Matter summary must be 5,000 characters or fewer.'),
    jurisdiction: z
      .string()
      .trim()
      .min(2, 'Jurisdiction must be at least 2 characters.')
      .max(200, 'Jurisdiction must be 200 characters or fewer.'),
    urgency: z.enum(intakeUrgencyValues),
    missingInformation: z
      .array(
        z
          .string()
          .trim()
          .min(2, 'Each missing-information item must be at least 2 characters.')
          .max(200, 'Each missing-information item must be 200 characters or fewer.'),
      )
      .max(20, 'List no more than 20 missing-information items.'),
    parties: z.array(intakePartySchema).max(20, 'Add no more than 20 parties at intake.'),
  })
  .strict();

export const intakeConversionResultSchema = z
  .object({
    status: z.literal('created'),
    intake_id: z.string().uuid(),
    intake_reference: z.string().regex(/^INT-[0-9A-F]{16}$/),
    public_reference: z.string().regex(/^INQ-[0-9A-F]{16}$/),
    replayed: z.boolean(),
  })
  .strict();

export type IntakePartyInput = z.infer<typeof intakePartySchema>;
export type CreateIntakeInput = z.infer<typeof createIntakeSchema>;
export type IntakeConversionResult = z.infer<typeof intakeConversionResultSchema>;

export interface RpcIntakeParty {
  contact_type: IntakePartyInput['contactType'];
  display_name: string;
  email: string | null;
  phone: string | null;
  alias: string | null;
  proposed_role: string;
  is_adverse: boolean;
  relationship_note: string | null;
}

export function parseCreateIntakeFormData(formData: FormData) {
  const rawParties = formData.get('parties');
  let parties: unknown = [];

  if (typeof rawParties === 'string' && rawParties.length > 0) {
    try {
      parties = JSON.parse(rawParties);
    } catch {
      parties = null;
    }
  }

  const rawMissingInformation = formData.get('missingInformation');
  const missingInformation =
    typeof rawMissingInformation === 'string'
      ? rawMissingInformation
          .split(/\r?\n/)
          .map((item) => item.trim())
          .filter(Boolean)
      : [];

  return createIntakeSchema.safeParse({
    inquiryId: formData.get('inquiryId'),
    idempotencyKey: formData.get('idempotencyKey'),
    summary: formData.get('summary'),
    jurisdiction: formData.get('jurisdiction'),
    urgency: formData.get('urgency'),
    missingInformation,
    parties,
  });
}

export function toRpcIntakeParty(party: IntakePartyInput): RpcIntakeParty {
  return {
    contact_type: party.contactType,
    display_name: party.displayName,
    email: party.email || null,
    phone: party.phone || null,
    alias: party.alias || null,
    proposed_role: party.proposedRole,
    is_adverse: party.isAdverse,
    relationship_note: party.relationshipNote || null,
  };
}
