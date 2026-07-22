'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import {
  RecordOfficeCallSchema,
  UpdateOfficeCallSchema,
} from '@/lib/validation/office-call';

function validationMessage(error: unknown, fallback: string): string {
  if (error instanceof z.ZodError) {
    return error.issues[0]?.message ?? fallback;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export async function recordOfficeCall(
  rawData: z.input<typeof RecordOfficeCallSchema>,
) {
  try {
    const data = RecordOfficeCallSchema.parse(rawData);
    const context = await requireFirmContext();
    const supabase = await createClient();

    const { data: callId, error } = await supabase.rpc('record_office_call', {
      p_firm_id: context.firm.id,
      p_caller_name: data.callerName,
      p_phone: data.phone,
      p_email: data.email ?? null,
      p_subject: data.subject,
      p_message: data.message,
      p_priority: data.priority,
      p_callback_needed: data.callbackNeeded,
      p_callback_for: data.callbackNeeded ? data.callbackFor ?? null : null,
      p_callback_due_at: data.callbackNeeded ? data.callbackDueAt ?? null : null,
      p_received_at: data.receivedAt,
    });

    if (error || !callId) {
      return {
        ok: false as const,
        message: error?.message ?? 'The call could not be recorded.',
      };
    }

    revalidatePath('/dashboard');
    revalidatePath('/dashboard/calls');

    return {
      ok: true as const,
      callId: callId as string,
      message: data.callbackNeeded
        ? 'Call recorded and added to the callback queue.'
        : 'Call recorded for office review.',
    };
  } catch (error: unknown) {
    return {
      ok: false as const,
      message: validationMessage(error, 'The call could not be recorded.'),
    };
  }
}

export async function updateOfficeCall(
  rawData: z.input<typeof UpdateOfficeCallSchema>,
) {
  try {
    const data = UpdateOfficeCallSchema.parse(rawData);
    await requireFirmContext();
    const supabase = await createClient();

    const { data: result, error } = await supabase.rpc('update_office_call_status', {
      p_call_id: data.callId,
      p_status: data.status,
      p_callback_for: data.status === 'callback_needed' ? data.callbackFor ?? null : null,
      p_callback_due_at: data.status === 'callback_needed' ? data.callbackDueAt ?? null : null,
      p_note: data.note || null,
    });

    if (error || !result?.[0]) {
      return {
        ok: false as const,
        message: error?.message ?? 'The call follow-up could not be saved.',
      };
    }

    revalidatePath('/dashboard');
    revalidatePath('/dashboard/calls');

    const messages = {
      callback_needed: 'Callback details saved.',
      completed: 'Call marked completed.',
      no_action: 'Call closed with no further action.',
    } as const;

    return {
      ok: true as const,
      status: result[0].status as string,
      rowVersion: result[0].row_version as number,
      message: messages[data.status],
    };
  } catch (error: unknown) {
    return {
      ok: false as const,
      message: validationMessage(error, 'The call follow-up could not be saved.'),
    };
  }
}
