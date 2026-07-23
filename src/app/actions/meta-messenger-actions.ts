'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';

const ConvertMessengerInquirySchema = z.object({
  conversationId: z.string().uuid(),
  fullName: z.string().trim().min(2, 'Please enter the sender’s full name.').max(150),
  email: z.string().trim().email('Please enter a valid email address.').max(254),
  phone: z.string().trim().max(40),
  preferredContact: z.enum(['email', 'phone']),
  subject: z.string().trim().min(3, 'Please enter a short subject.').max(200),
  message: z
    .string()
    .trim()
    .min(20, 'Please enter a brief general description of the concern.')
    .max(5000),
  idempotencyKey: z.string().uuid(),
});

interface ConversionResult {
  status?: unknown;
  inquiry_id?: unknown;
  public_reference?: unknown;
  replayed?: unknown;
}

function mapConversionError(error: { code?: string | null; message?: string | null } | null) {
  const code = error?.code ?? '';
  const message = error?.message ?? '';

  if (code === '42501') {
    return 'You are not authorized to convert this Messenger inquiry.';
  }
  if (code === '23514' || message.includes('not yet confirmed consent')) {
    return 'The sender must confirm consent in Messenger before this can become a formal inquiry.';
  }
  if (code === '23505') {
    return 'This conversation has already been converted.';
  }
  if (message.includes('complete the required inquiry details')) {
    return 'Please review the required inquiry details before saving.';
  }
  return 'The Messenger inquiry could not be converted right now.';
}

export async function convertMessengerConversationToInquiry(
  rawData: z.input<typeof ConvertMessengerInquirySchema>,
) {
  try {
    const data = ConvertMessengerInquirySchema.parse(rawData);
    await requireFirmContext();
    const supabase = await createClient();
    const requestId = crypto.randomUUID();

    const { data: resultData, error } = await supabase.rpc(
      'convert_meta_messenger_conversation_to_inquiry',
      {
        p_conversation_id: data.conversationId,
        p_full_name: data.fullName,
        p_email: data.email,
        p_phone: data.phone || null,
        p_preferred_contact: data.preferredContact,
        p_subject: data.subject,
        p_message: data.message,
        p_request_id: requestId,
        p_idempotency_key: data.idempotencyKey,
      },
    );

    const result = resultData as ConversionResult | null;
    if (
      error
      || result?.status !== 'accepted'
      || typeof result.inquiry_id !== 'string'
      || typeof result.public_reference !== 'string'
    ) {
      return {
        ok: false as const,
        message: mapConversionError(error),
        requestId,
      };
    }

    revalidatePath('/dashboard');
    revalidatePath('/dashboard/messenger');
    revalidatePath('/dashboard/inquiries');

    return {
      ok: true as const,
      inquiryId: result.inquiry_id,
      reference: result.public_reference,
      replayed: result.replayed === true,
      message: result.replayed === true
        ? `Already converted as ${result.public_reference}.`
        : `Formal inquiry ${result.public_reference} was created.`,
    };
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      return {
        ok: false as const,
        message: error.issues[0]?.message ?? 'Please review the required inquiry details.',
      };
    }

    return {
      ok: false as const,
      message: 'The Messenger inquiry could not be converted right now.',
    };
  }
}
