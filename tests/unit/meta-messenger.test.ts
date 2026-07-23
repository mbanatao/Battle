// @vitest-environment node

import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  constantTimeTokenMatch,
  createMetaSenderKey,
  hashMetaPayload,
  parseMetaMessengerPayload,
  verifyMetaWebhookSignature,
} from '@/lib/integrations/meta/messenger-core';

const appSecret = 'synthetic-meta-app-secret';
const identitySecret = 'synthetic-messenger-identity-secret-at-least-32-characters';
const pageId = '100200300';

function signed(rawBody: string) {
  return `sha256=${createHmac('sha256', appSecret).update(rawBody).digest('hex')}`;
}

describe('Meta Messenger webhook security', () => {
  it('verifies the signature over the exact raw body', () => {
    const body = JSON.stringify({ object: 'page', entry: [] });

    expect(verifyMetaWebhookSignature(body, signed(body), appSecret)).toBe(true);
    expect(verifyMetaWebhookSignature(`${body}\n`, signed(body), appSecret)).toBe(false);
    expect(verifyMetaWebhookSignature(body, null, appSecret)).toBe(false);
    expect(verifyMetaWebhookSignature(body, 'sha1=bad', appSecret)).toBe(false);
  });

  it('compares webhook verification tokens without ordinary string equality', () => {
    expect(constantTimeTokenMatch('synthetic-verify-token', 'synthetic-verify-token')).toBe(true);
    expect(constantTimeTokenMatch('wrong-token', 'synthetic-verify-token')).toBe(false);
    expect(constantTimeTokenMatch(null, 'synthetic-verify-token')).toBe(false);
  });

  it('creates stable non-reversible hashes for payloads and Page-scoped senders', () => {
    expect(hashMetaPayload('same')).toMatch(/^[0-9a-f]{64}$/);
    expect(hashMetaPayload('same')).toBe(hashMetaPayload('same'));

    const first = createMetaSenderKey(pageId, 'sender-1', identitySecret);
    const second = createMetaSenderKey(pageId, 'sender-1', identitySecret);
    expect(first).toBe(second);
    expect(first).toMatch(/^[0-9a-f]{64}$/);
    expect(first).not.toContain('sender-1');
    expect(createMetaSenderKey('different-page', 'sender-1', identitySecret)).not.toBe(first);
  });
});

describe('Meta Messenger payload parser', () => {
  it('parses an inbound text message and exact YES consent reply', () => {
    const events = parseMetaMessengerPayload(
      {
        object: 'page',
        entry: [
          {
            id: pageId,
            messaging: [
              {
                sender: { id: 'psid-synthetic-1' },
                recipient: { id: pageId },
                timestamp: 1784808000000,
                message: { mid: 'mid.synthetic.1', text: 'YES' },
              },
            ],
          },
        ],
      },
      pageId,
    );

    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      pageId,
      senderId: 'psid-synthetic-1',
      providerMessageId: 'mid.synthetic.1',
      eventKey: 'message:mid.synthetic.1',
      messageType: 'text',
      body: 'YES',
      consentReply: 'yes',
    });
  });

  it('does not treat conversational text containing yes as consent', () => {
    const events = parseMetaMessengerPayload(
      {
        object: 'page',
        entry: [
          {
            id: pageId,
            messaging: [
              {
                sender: { id: 'psid-synthetic-2' },
                timestamp: 1784808000001,
                message: { mid: 'mid.synthetic.2', text: 'Yes, I have a question.' },
              },
            ],
          },
        ],
      },
      pageId,
    );

    expect(events[0]?.consentReply).toBeNull();
  });

  it('records attachment presence without inventing text or attachment contents', () => {
    const events = parseMetaMessengerPayload(
      {
        object: 'page',
        entry: [
          {
            id: pageId,
            messaging: [
              {
                sender: { id: 'psid-synthetic-3' },
                timestamp: 1784808000002,
                message: {
                  mid: 'mid.synthetic.3',
                  attachments: [{ type: 'file', payload: { url: 'https://example.invalid/private' } }],
                },
              },
            ],
          },
        ],
      },
      pageId,
    );

    expect(events[0]).toMatchObject({
      messageType: 'attachment',
      body: null,
      consentReply: null,
    });
    expect(JSON.stringify(events[0])).not.toContain('example.invalid');
  });

  it('ignores echoes, wrong Page IDs and malformed events', () => {
    const events = parseMetaMessengerPayload(
      {
        object: 'page',
        entry: [
          {
            id: pageId,
            messaging: [
              {
                sender: { id: 'psid-synthetic-4' },
                timestamp: 1784808000003,
                message: { mid: 'mid.synthetic.echo', text: 'office reply', is_echo: true },
              },
              { sender: {}, message: {} },
            ],
          },
          {
            id: 'another-page',
            messaging: [
              {
                sender: { id: 'psid-other' },
                timestamp: 1784808000004,
                message: { mid: 'mid.other', text: 'wrong page' },
              },
            ],
          },
        ],
      },
      pageId,
    );

    expect(events).toEqual([]);
  });
});
