import { NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import {
  constantTimeTokenMatch,
  createMetaSenderKey,
  hashMetaPayload,
  parseMetaMessengerPayload,
  verifyMetaWebhookSignature,
} from '@/lib/integrations/meta/messenger-core';
import {
  getMetaMessengerConfig,
  META_MESSENGER_AUTO_ACKNOWLEDGEMENT,
  sendMetaMessengerAcknowledgement,
} from '@/lib/integrations/meta/messenger-server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const MAX_WEBHOOK_BYTES = 1_000_000;

type IngestResult = {
  status?: unknown;
  conversation_id?: unknown;
  should_auto_ack?: unknown;
};

function response(
  body: Record<string, unknown>,
  status = 200,
  requestId?: string,
) {
  const headers = new Headers({ 'Cache-Control': 'no-store' });
  if (requestId) headers.set('X-Request-ID', requestId);
  return NextResponse.json(body, { status, headers });
}

export async function GET(request: Request) {
  try {
    const config = getMetaMessengerConfig();
    const url = new URL(request.url);
    const mode = url.searchParams.get('hub.mode');
    const token = url.searchParams.get('hub.verify_token');
    const challenge = url.searchParams.get('hub.challenge');

    if (
      mode === 'subscribe'
      && challenge
      && constantTimeTokenMatch(token, config.verifyToken)
    ) {
      return new Response(challenge, {
        status: 200,
        headers: { 'Cache-Control': 'no-store', 'Content-Type': 'text/plain' },
      });
    }

    return new Response('Forbidden', { status: 403 });
  } catch {
    return new Response('Messenger integration unavailable', { status: 503 });
  }
}

export async function POST(request: Request) {
  const requestId = crypto.randomUUID();
  let config: ReturnType<typeof getMetaMessengerConfig>;

  try {
    config = getMetaMessengerConfig();
  } catch {
    return response({ message: 'Messenger integration unavailable.' }, 503, requestId);
  }

  const contentLength = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(contentLength) && contentLength > MAX_WEBHOOK_BYTES) {
    return response({ message: 'Payload too large.' }, 413, requestId);
  }

  const rawBody = await request.text();
  if (Buffer.byteLength(rawBody, 'utf8') > MAX_WEBHOOK_BYTES) {
    return response({ message: 'Payload too large.' }, 413, requestId);
  }

  if (
    !verifyMetaWebhookSignature(
      rawBody,
      request.headers.get('x-hub-signature-256'),
      config.appSecret,
    )
  ) {
    return response({ message: 'Invalid webhook signature.' }, 401, requestId);
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return response({ message: 'Invalid webhook payload.' }, 400, requestId);
  }

  const events = parseMetaMessengerPayload(payload, config.pageId);
  if (events.length === 0) {
    return response({ received: true, processed: 0 }, 200, requestId);
  }

  const supabase = getSupabaseAdminClient();
  const payloadHash = hashMetaPayload(rawBody);
  let processed = 0;
  let failed = 0;

  for (const event of events.slice(0, 100)) {
    const eventRequestId = crypto.randomUUID();
    const senderKeyHash = createMetaSenderKey(
      event.pageId,
      event.senderId,
      config.identitySecret,
    );

    const { data, error } = await supabase.rpc('ingest_meta_messenger_message', {
      p_firm_slug: config.firmSlug,
      p_page_id: event.pageId,
      p_sender_psid: event.senderId,
      p_sender_key_hash: senderKeyHash,
      p_event_key: event.eventKey,
      p_event_type: event.eventType,
      p_provider_message_id: event.providerMessageId,
      p_message_type: event.messageType,
      p_body: event.body,
      p_provider_timestamp: event.providerTimestamp,
      p_payload_hash: payloadHash,
      p_request_id: eventRequestId,
      p_consent_reply: event.consentReply,
    });

    if (error) {
      failed += 1;
      console.error('Meta Messenger event ingest failed', {
        code: error.code,
        requestId: eventRequestId,
      });
      continue;
    }

    const result = data as IngestResult | null;
    if (result?.status === 'accepted') processed += 1;

    if (
      result?.should_auto_ack === true
      && typeof result.conversation_id === 'string'
      && config.autoAckEnabled
    ) {
      try {
        const acknowledgement = await sendMetaMessengerAcknowledgement({
          config,
          recipientId: event.senderId,
        });

        const { error: recordError } = await supabase.rpc(
          'record_meta_messenger_auto_ack',
          {
            p_conversation_id: result.conversation_id,
            p_provider_message_id: acknowledgement.messageId,
            p_body: META_MESSENGER_AUTO_ACKNOWLEDGEMENT,
            p_request_id: eventRequestId,
            p_idempotency_key: `meta-auto-ack:${result.conversation_id}`,
          },
        );

        if (recordError) {
          failed += 1;
          console.error('Meta Messenger acknowledgement record failed', {
            code: recordError.code,
            requestId: eventRequestId,
          });
        }
      } catch (error: unknown) {
        failed += 1;
        console.error('Meta Messenger acknowledgement failed', {
          message: error instanceof Error ? error.message : 'Unknown error',
          requestId: eventRequestId,
        });
      }
    }
  }

  if (failed > 0) {
    return response(
      { received: true, processed, failed, message: 'Some events will be retried.' },
      503,
      requestId,
    );
  }

  return response({ received: true, processed, failed: 0 }, 200, requestId);
}
