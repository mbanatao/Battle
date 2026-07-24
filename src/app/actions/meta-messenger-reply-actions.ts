'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireFirmContext } from '@/lib/auth/current-firm';
import {
  getMetaMessengerConfig,
  sendMetaMessengerText,
} from '@/lib/integrations/meta/messenger-server';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

const replyId = z.string().uuid();
const rowVersion = z.number().int().positive();
const replyBody = z.string().trim().min(2, 'Please write the reply first.').max(2000);

const CreateReplySchema = z.object({
  conversationId: z.string().uuid(),
  body: replyBody,
  idempotencyKey: z.string().uuid(),
});

const UpdateReplySchema = z.object({
  replyId,
  body: replyBody,
  expectedRowVersion: rowVersion,
});

const TransitionReplySchema = z.object({
  replyId,
  expectedRowVersion: rowVersion,
});

const ReturnReplySchema = TransitionReplySchema.extend({
  note: z.string().trim().min(2, 'Please explain what should be changed.').max(2000),
});

type RpcResult = {
  status?: unknown;
  reply_id?: unknown;
  row_version?: unknown;
  replayed?: unknown;
  conversation_id?: unknown;
};

type DeliveryTarget = {
  reply_id?: unknown;
  conversation_id?: unknown;
  firm_id?: unknown;
  page_id?: unknown;
  sender_psid?: unknown;
  body?: unknown;
};

function revalidateMessenger() {
  revalidatePath('/dashboard');
  revalidatePath('/dashboard/messenger');
}

function validationMessage(error: unknown, fallback: string) {
  if (error instanceof z.ZodError) return error.issues[0]?.message ?? fallback;
  return fallback;
}

function mapReplyError(
  error: { code?: string | null; message?: string | null } | null,
  fallback: string,
) {
  const code = error?.code ?? '';
  const message = error?.message ?? '';

  if (code === '40001' || message.includes('changed by someone else')) {
    return 'This reply was just changed by someone else. Please refresh and try again.';
  }
  if (code === '42501') {
    return message.includes('lawyer')
      ? 'A lawyer must review and approve this reply.'
      : 'You are not authorized to do this.';
  }
  if (code === '23514') {
    return message || fallback;
  }
  return fallback;
}

function successfulResult(value: unknown): RpcResult | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as RpcResult;
}

async function runTransition(
  functionName: string,
  parameters: Record<string, unknown>,
  successMessage: string,
  fallback: string,
) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc(functionName, parameters);
  const result = successfulResult(data);

  if (error || !result || typeof result.reply_id !== 'string') {
    return { ok: false as const, message: mapReplyError(error, fallback) };
  }

  revalidateMessenger();
  return {
    ok: true as const,
    message: successMessage,
    replyId: result.reply_id,
    status: typeof result.status === 'string' ? result.status : undefined,
    rowVersion: typeof result.row_version === 'number' ? result.row_version : undefined,
  };
}

export async function createMessengerReplyDraft(rawData: z.input<typeof CreateReplySchema>) {
  try {
    const data = CreateReplySchema.parse(rawData);
    await requireFirmContext();
    return await runTransition(
      'create_meta_messenger_reply_draft',
      {
        p_conversation_id: data.conversationId,
        p_body: data.body,
        p_request_id: crypto.randomUUID(),
        p_idempotency_key: data.idempotencyKey,
      },
      'Reply draft saved.',
      'The reply draft could not be saved.',
    );
  } catch (error: unknown) {
    return { ok: false as const, message: validationMessage(error, 'The reply draft could not be saved.') };
  }
}

export async function updateMessengerReplyDraft(rawData: z.input<typeof UpdateReplySchema>) {
  try {
    const data = UpdateReplySchema.parse(rawData);
    await requireFirmContext();
    return await runTransition(
      'update_meta_messenger_reply_draft',
      {
        p_reply_id: data.replyId,
        p_body: data.body,
        p_expected_row_version: data.expectedRowVersion,
        p_request_id: crypto.randomUUID(),
      },
      'Reply changes saved.',
      'The reply could not be updated.',
    );
  } catch (error: unknown) {
    return { ok: false as const, message: validationMessage(error, 'The reply could not be updated.') };
  }
}

export async function submitMessengerReplyForApproval(
  rawData: z.input<typeof TransitionReplySchema>,
) {
  try {
    const data = TransitionReplySchema.parse(rawData);
    await requireFirmContext();
    return await runTransition(
      'submit_meta_messenger_reply_for_approval',
      {
        p_reply_id: data.replyId,
        p_expected_row_version: data.expectedRowVersion,
        p_request_id: crypto.randomUUID(),
      },
      'Sent to a lawyer for approval.',
      'The reply could not be submitted for approval.',
    );
  } catch (error: unknown) {
    return { ok: false as const, message: validationMessage(error, 'The reply could not be submitted.') };
  }
}

export async function approveMessengerReply(rawData: z.input<typeof TransitionReplySchema>) {
  try {
    const data = TransitionReplySchema.parse(rawData);
    await requireFirmContext();
    return await runTransition(
      'approve_meta_messenger_reply',
      {
        p_reply_id: data.replyId,
        p_expected_row_version: data.expectedRowVersion,
        p_request_id: crypto.randomUUID(),
      },
      'Reply approved. It is ready to send.',
      'The reply could not be approved.',
    );
  } catch (error: unknown) {
    return { ok: false as const, message: validationMessage(error, 'The reply could not be approved.') };
  }
}

export async function returnMessengerReply(rawData: z.input<typeof ReturnReplySchema>) {
  try {
    const data = ReturnReplySchema.parse(rawData);
    await requireFirmContext();
    return await runTransition(
      'return_meta_messenger_reply',
      {
        p_reply_id: data.replyId,
        p_note: data.note,
        p_expected_row_version: data.expectedRowVersion,
        p_request_id: crypto.randomUUID(),
      },
      'Returned to the author with instructions.',
      'The reply could not be returned.',
    );
  } catch (error: unknown) {
    return { ok: false as const, message: validationMessage(error, 'The reply could not be returned.') };
  }
}

export async function cancelMessengerReply(rawData: z.input<typeof TransitionReplySchema>) {
  try {
    const data = TransitionReplySchema.parse(rawData);
    await requireFirmContext();
    return await runTransition(
      'cancel_meta_messenger_reply',
      {
        p_reply_id: data.replyId,
        p_expected_row_version: data.expectedRowVersion,
        p_request_id: crypto.randomUUID(),
      },
      'Reply cancelled.',
      'The reply could not be cancelled.',
    );
  } catch (error: unknown) {
    return { ok: false as const, message: validationMessage(error, 'The reply could not be cancelled.') };
  }
}

export async function sendApprovedMessengerReply(rawData: z.input<typeof TransitionReplySchema>) {
  let replyId: string | null = null;
  let requestId: string | null = null;

  try {
    const data = TransitionReplySchema.parse(rawData);
    const context = await requireFirmContext();
    const config = getMetaMessengerConfig();

    if (!config.staffReplyEnabled) {
      return {
        ok: false as const,
        message: 'Staff Messenger sending is still disabled. The reply remains approved and unsent.',
      };
    }

    requestId = crypto.randomUUID();
    replyId = data.replyId;
    const supabase = await createClient();
    const { data: claimData, error: claimError } = await supabase.rpc(
      'claim_meta_messenger_reply_for_send',
      {
        p_reply_id: data.replyId,
        p_expected_row_version: data.expectedRowVersion,
        p_request_id: requestId,
      },
    );
    const claim = successfulResult(claimData);

    if (claimError || !claim || claim.status !== 'sending') {
      return {
        ok: false as const,
        message: mapReplyError(claimError, 'The approved reply could not be prepared for sending.'),
      };
    }

    const admin = getSupabaseAdminClient();
    const { data: targetData, error: targetError } = await admin.rpc(
      'get_meta_messenger_reply_delivery_target',
      { p_reply_id: replyId, p_request_id: requestId },
    );
    const target = targetData as DeliveryTarget | null;

    if (
      targetError
      || !target
      || target.firm_id !== context.firm.id
      || target.page_id !== config.pageId
      || typeof target.sender_psid !== 'string'
      || typeof target.body !== 'string'
    ) {
      await admin.rpc('fail_meta_messenger_reply_send', {
        p_reply_id: replyId,
        p_request_id: requestId,
        p_failure_code: 'delivery_target_unavailable',
      });
      return {
        ok: false as const,
        message: 'The approved reply could not be matched to the configured Facebook Page.',
      };
    }

    let providerMessageId: string;
    try {
      const sent = await sendMetaMessengerText({
        config,
        recipientId: target.sender_psid,
        text: target.body,
      });
      providerMessageId = sent.messageId;
    } catch {
      await admin.rpc('fail_meta_messenger_reply_send', {
        p_reply_id: replyId,
        p_request_id: requestId,
        p_failure_code: 'meta_send_failed',
      });
      return {
        ok: false as const,
        message: 'Facebook did not accept the reply. It was not marked as sent and may be reviewed again.',
      };
    }

    const { data: messageId, error: completeError } = await admin.rpc(
      'complete_meta_messenger_reply_send',
      {
        p_reply_id: replyId,
        p_request_id: requestId,
        p_provider_message_id: providerMessageId,
      },
    );

    if (completeError || typeof messageId !== 'string') {
      return {
        ok: false as const,
        message: 'Facebook accepted the reply, but Battle could not finish recording it. Do not resend; contact the system administrator.',
      };
    }

    revalidateMessenger();
    return { ok: true as const, message: 'Approved reply sent and recorded in Battle.' };
  } catch (error: unknown) {
    if (replyId && requestId) {
      try {
        await getSupabaseAdminClient().rpc('fail_meta_messenger_reply_send', {
          p_reply_id: replyId,
          p_request_id: requestId,
          p_failure_code: 'unexpected_send_failure',
        });
      } catch {
        // The original safe error is returned below; no raw integration error is exposed.
      }
    }

    return {
      ok: false as const,
      message: validationMessage(error, 'The approved reply could not be sent.'),
    };
  }
}
