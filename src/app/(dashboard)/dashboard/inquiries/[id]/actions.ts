'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import {
  intakeConversionResultSchema,
  parseCreateIntakeFormData,
  toRpcIntakeParty,
} from '@/lib/validation/intakes';

type IntakeActionErrorCode =
  | 'FORBIDDEN'
  | 'VALIDATION_FAILED'
  | 'CONFLICT'
  | 'INTERNAL_ERROR';

export type IntakeActionState =
  | {
      ok: false;
      code: null;
      message: null;
      requestId: null;
      fieldErrors?: Record<string, string[]>;
    }
  | {
      ok: false;
      code: IntakeActionErrorCode;
      message: string;
      requestId: string;
      fieldErrors?: Record<string, string[]>;
    }
  | {
      ok: true;
      message: string;
      requestId: string;
      intakeId: string;
      intakeReference: string;
      publicReference: string;
      replayed: boolean;
    };

const intakeTeamRoles = [
  'firm_admin',
  'managing_partner',
  'partner',
  'associate',
  'paralegal',
  'legal_secretary',
] as const;

export async function createIntakeFromInquiryAction(
  _previousState: IntakeActionState,
  formData: FormData,
): Promise<IntakeActionState> {
  const requestId = randomUUID();
  const parsed = parseCreateIntakeFormData(formData);

  if (!parsed.success) {
    const flattened = parsed.error.flatten().fieldErrors;
    const fieldErrors = Object.fromEntries(
      Object.entries(flattened).filter(
        (entry): entry is [string, string[]] => Array.isArray(entry[1]),
      ),
    );

    return {
      ok: false,
      code: 'VALIDATION_FAILED',
      message: 'Review the highlighted intake information and try again.',
      requestId,
      fieldErrors,
    };
  }

  const context = await requireFirmContext();

  if (!intakeTeamRoles.includes(context.membership.role as (typeof intakeTeamRoles)[number])) {
    return {
      ok: false,
      code: 'FORBIDDEN',
      message: 'This intake action is not available to your office role.',
      requestId,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('create_intake_from_inquiry', {
    p_idempotency_key: parsed.data.idempotencyKey,
    p_inquiry_id: parsed.data.inquiryId,
    p_jurisdiction: parsed.data.jurisdiction,
    p_missing_information: parsed.data.missingInformation,
    p_parties: parsed.data.parties.map(toRpcIntakeParty),
    p_request_id: requestId,
    p_summary: parsed.data.summary,
    p_urgency: parsed.data.urgency,
  });

  if (error) {
    console.error('Structured intake conversion failed', {
      requestId,
      databaseCode: error.code ?? 'unknown',
    });

    if (error.code === '42501') {
      return {
        ok: false,
        code: 'FORBIDDEN',
        message: 'This inquiry is not available for intake conversion.',
        requestId,
      };
    }

    if (error.code === '22023') {
      return {
        ok: false,
        code: 'VALIDATION_FAILED',
        message: 'Some intake information was not accepted. Review it and try again.',
        requestId,
      };
    }

    if (error.code === '23514' || error.code === '23505') {
      return {
        ok: false,
        code: 'CONFLICT',
        message: 'This inquiry could not be converted in its current state. Refresh before retrying.',
        requestId,
      };
    }

    return {
      ok: false,
      code: 'INTERNAL_ERROR',
      message: 'The intake could not be created right now. No partial intake was saved.',
      requestId,
    };
  }

  const result = intakeConversionResultSchema.safeParse(data);

  if (!result.success) {
    console.error('Structured intake conversion returned an invalid result', { requestId });
    return {
      ok: false,
      code: 'INTERNAL_ERROR',
      message: 'The intake response could not be verified. Refresh before trying again.',
      requestId,
    };
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/inquiries');
  revalidatePath(`/dashboard/inquiries/${parsed.data.inquiryId}`);
  revalidatePath('/dashboard/intakes');
  revalidatePath(`/dashboard/intakes/${result.data.intake_id}`);

  return {
    ok: true,
    message: result.data.replayed
      ? 'This inquiry was already converted. The existing intake is shown below.'
      : 'The structured intake was created and assigned to you.',
    requestId,
    intakeId: result.data.intake_id,
    intakeReference: result.data.intake_reference,
    publicReference: result.data.public_reference,
    replayed: result.data.replayed,
  };
}
