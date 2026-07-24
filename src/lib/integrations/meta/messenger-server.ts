import 'server-only';

import { FIRM_IDENTITY } from '@/lib/firm/identity';

export interface MetaMessengerConfig {
  enabled: true;
  appSecret: string;
  pageId: string;
  verifyToken: string;
  identitySecret: string;
  firmSlug: string;
  autoAckEnabled: boolean;
  staffReplyEnabled: boolean;
  pageAccessToken: string | null;
  graphApiVersion: string | null;
}

function required(
  env: Record<string, string | undefined>,
  name: string,
  minimumLength = 1,
): string {
  const value = env[name]?.trim();
  if (!value || value.length < minimumLength) {
    throw new Error(`${name} is not configured.`);
  }
  return value;
}

export function getMetaMessengerConfig(
  env: Record<string, string | undefined> = process.env,
): MetaMessengerConfig {
  if (env.META_MESSENGER_ENABLED !== '1') {
    throw new Error('META_MESSENGER_ENABLED is not enabled.');
  }

  const autoAckEnabled = env.META_AUTO_ACK_ENABLED === '1';
  const staffReplyEnabled = env.META_STAFF_REPLY_ENABLED === '1';
  const outboundEnabled = autoAckEnabled || staffReplyEnabled;
  const graphApiVersion = outboundEnabled
    ? required(env, 'META_GRAPH_API_VERSION', 4)
    : env.META_GRAPH_API_VERSION?.trim() || null;

  if (graphApiVersion && !/^v\d+\.\d+$/.test(graphApiVersion)) {
    throw new Error('META_GRAPH_API_VERSION must look like v23.0.');
  }

  return {
    enabled: true,
    appSecret: required(env, 'META_APP_SECRET', 16),
    pageId: required(env, 'META_PAGE_ID', 2),
    verifyToken: required(env, 'META_WEBHOOK_VERIFY_TOKEN', 16),
    identitySecret: required(env, 'META_MESSENGER_IDENTITY_SECRET', 32),
    firmSlug: required(env, 'META_MESSENGER_FIRM_SLUG', 2),
    autoAckEnabled,
    staffReplyEnabled,
    pageAccessToken: outboundEnabled
      ? required(env, 'META_PAGE_ACCESS_TOKEN', 16)
      : null,
    graphApiVersion,
  };
}

export const META_MESSENGER_AUTO_ACKNOWLEDGEMENT = [
  `Thank you for contacting ${FIRM_IDENTITY.officialName}.`,
  '',
  'Please reply with your full name, email address, callback number, and a brief general description of your concern.',
  '',
  'Please do not send confidential documents through Messenger unless the office asks for them. Sending a message does not create an attorney-client relationship.',
  '',
  'Reply YES to confirm that the office may store and review the information you provide for the purpose of responding to this inquiry. Reply NO if you do not consent.',
  '',
  `For urgent or time-sensitive concerns, call ${FIRM_IDENTITY.landline.display} or ${FIRM_IDENTITY.mobile.display}.`,
].join('\n');

export async function sendMetaMessengerText(input: {
  config: MetaMessengerConfig;
  recipientId: string;
  text: string;
}): Promise<{ messageId: string }> {
  const { config, recipientId, text } = input;
  if (!config.pageAccessToken || !config.graphApiVersion) {
    throw new Error('Meta outbound messaging is not configured.');
  }
  if (!recipientId.trim() || !text.trim() || text.length > 2000) {
    throw new Error('The Messenger reply is invalid.');
  }

  const response = await fetch(
    `https://graph.facebook.com/${config.graphApiVersion}/${encodeURIComponent(config.pageId)}/messages`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.pageAccessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        recipient: { id: recipientId },
        messaging_type: 'RESPONSE',
        message: { text },
      }),
      signal: AbortSignal.timeout(5000),
    },
  );

  if (!response.ok) {
    throw new Error(`Meta Send API returned ${response.status}.`);
  }

  const result: unknown = await response.json();
  if (!result || typeof result !== 'object' || Array.isArray(result)) {
    throw new Error('Meta Send API returned an invalid response.');
  }

  const messageId = (result as { message_id?: unknown }).message_id;
  if (typeof messageId !== 'string' || !messageId) {
    throw new Error('Meta Send API did not return a message identifier.');
  }

  return { messageId };
}

export async function sendMetaMessengerAcknowledgement(input: {
  config: MetaMessengerConfig;
  recipientId: string;
}): Promise<{ messageId: string }> {
  if (!input.config.autoAckEnabled) {
    throw new Error('Meta automatic acknowledgement is not configured.');
  }

  return sendMetaMessengerText({
    config: input.config,
    recipientId: input.recipientId,
    text: META_MESSENGER_AUTO_ACKNOWLEDGEMENT,
  });
}
