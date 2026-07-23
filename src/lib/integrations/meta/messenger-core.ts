import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export type MetaConsentReply = 'yes' | 'no' | null;
export type MetaMessengerMessageType = 'text' | 'attachment';

export interface MetaMessengerInboundEvent {
  pageId: string;
  senderId: string;
  providerMessageId: string;
  eventKey: string;
  eventType: 'message';
  messageType: MetaMessengerMessageType;
  body: string | null;
  providerTimestamp: string;
  consentReply: MetaConsentReply;
}

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function stringValue(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function finiteTimestamp(value: unknown): string | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function hashMetaPayload(rawBody: string): string {
  return createHash('sha256').update(rawBody, 'utf8').digest('hex');
}

export function createMetaSenderKey(
  pageId: string,
  senderId: string,
  identitySecret: string,
): string {
  return createHmac('sha256', identitySecret)
    .update(`${pageId}:${senderId}`, 'utf8')
    .digest('hex');
}

export function verifyMetaWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  appSecret: string,
): boolean {
  const match = /^sha256=([0-9a-f]{64})$/i.exec(signatureHeader ?? '');
  if (!match) return false;

  const supplied = Buffer.from(match[1].toLowerCase(), 'hex');
  const expected = createHmac('sha256', appSecret).update(rawBody, 'utf8').digest();

  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

export function constantTimeTokenMatch(received: string | null, expected: string): boolean {
  if (!received) return false;
  const receivedBuffer = Buffer.from(received, 'utf8');
  const expectedBuffer = Buffer.from(expected, 'utf8');
  return receivedBuffer.length === expectedBuffer.length
    && timingSafeEqual(receivedBuffer, expectedBuffer);
}

function consentReplyFromText(text: string | null): MetaConsentReply {
  const normalized = text?.trim().toLowerCase();
  if (normalized === 'yes') return 'yes';
  if (normalized === 'no') return 'no';
  return null;
}

/**
 * Parses only inbound Page messages. Echoes, delivery receipts, read receipts,
 * malformed entries and events for another Page are ignored. Raw Page-scoped
 * sender identifiers are returned only to the server route and are never put in
 * browser-visible state or logs.
 */
export function parseMetaMessengerPayload(
  payload: unknown,
  expectedPageId: string,
): MetaMessengerInboundEvent[] {
  if (!isRecord(payload) || payload.object !== 'page' || !Array.isArray(payload.entry)) {
    return [];
  }

  const events: MetaMessengerInboundEvent[] = [];

  for (const entryValue of payload.entry) {
    if (!isRecord(entryValue)) continue;
    const pageId = stringValue(entryValue.id);
    if (!pageId || pageId !== expectedPageId || !Array.isArray(entryValue.messaging)) continue;

    for (const messagingValue of entryValue.messaging) {
      if (!isRecord(messagingValue)) continue;
      const sender = isRecord(messagingValue.sender) ? messagingValue.sender : null;
      const message = isRecord(messagingValue.message) ? messagingValue.message : null;
      const senderId = sender ? stringValue(sender.id) : null;
      const providerTimestamp = finiteTimestamp(messagingValue.timestamp);
      const providerMessageId = message ? stringValue(message.mid) : null;
      const isEcho = message?.is_echo === true;

      if (!senderId || !providerTimestamp || !providerMessageId || !message || isEcho) continue;

      const body = stringValue(message.text);
      const hasAttachments = Array.isArray(message.attachments) && message.attachments.length > 0;
      if (!body && !hasAttachments) continue;

      events.push({
        pageId,
        senderId,
        providerMessageId,
        eventKey: `message:${providerMessageId}`,
        eventType: 'message',
        messageType: body ? 'text' : 'attachment',
        body,
        providerTimestamp,
        consentReply: consentReplyFromText(body),
      });
    }
  }

  return events;
}
