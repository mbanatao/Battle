import Link from 'next/link';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import type { MembershipRole } from '@/types/domain';
import { MessengerConversionForm } from './MessengerConversionForm';
import {
  MessengerReplyPanel,
  type MessengerReplyRecord,
} from './MessengerReplyPanel';

interface MessengerConversation {
  id: string;
  display_label: string;
  status: 'new' | 'awaiting_details' | 'ready_for_review' | 'converted' | 'spam' | 'closed';
  consent_status: 'not_requested' | 'requested' | 'confirmed' | 'declined';
  formal_inquiry_id: string | null;
  unread_count: number;
  last_message_at: string;
  assigned_to: string | null;
}

interface MessengerMessage {
  id: string;
  conversation_id: string;
  direction: 'inbound' | 'outbound';
  message_type: 'text' | 'attachment' | 'postback' | 'system';
  status: 'received' | 'sent' | 'delivered' | 'read' | 'failed';
  body: string | null;
  provider_timestamp: string;
}

const STATUS_LABELS: Record<MessengerConversation['status'], string> = {
  new: 'New',
  awaiting_details: 'Waiting for details',
  ready_for_review: 'Ready for office review',
  converted: 'Formal inquiry created',
  spam: 'Spam',
  closed: 'Closed',
};

const CONSENT_LABELS: Record<MessengerConversation['consent_status'], string> = {
  not_requested: 'Not requested',
  requested: 'Waiting for YES or NO',
  confirmed: 'Confirmed by sender',
  declined: 'Declined by sender',
};

const REPLY_APPROVER_ROLES: readonly MembershipRole[] = [
  'firm_admin',
  'managing_partner',
  'partner',
  'associate',
];

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-PH', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Manila',
  }).format(new Date(value));
}

export default async function MessengerQueuePage() {
  const context = await requireFirmContext();
  const supabase = await createClient();
  const canApproveReplies = REPLY_APPROVER_ROLES.includes(context.membership.role);

  const { data: conversationRows, error: conversationError } = await supabase
    .from('meta_messenger_conversations')
    .select(
      'id, display_label, status, consent_status, formal_inquiry_id, unread_count, last_message_at, assigned_to',
    )
    .eq('firm_id', context.firm.id)
    .order('last_message_at', { ascending: false })
    .limit(100);

  if (conversationError) {
    return (
      <div className="rounded-md border border-destructive/40 bg-destructive/10 p-5" role="alert">
        Messenger inquiries could not be loaded. Please try again or contact the system administrator.
      </div>
    );
  }

  const conversations = (conversationRows ?? []) as MessengerConversation[];
  const conversationIds = conversations.map((conversation) => conversation.id);
  const inquiryIds = conversations
    .map((conversation) => conversation.formal_inquiry_id)
    .filter((value): value is string => Boolean(value));

  const [{ data: messageRows }, { data: inquiryRows }, { data: replyRows }] = await Promise.all([
    conversationIds.length > 0
      ? supabase
          .from('meta_messenger_messages')
          .select('id, conversation_id, direction, message_type, status, body, provider_timestamp')
          .eq('firm_id', context.firm.id)
          .in('conversation_id', conversationIds)
          .order('provider_timestamp', { ascending: true })
          .limit(1000)
      : Promise.resolve({ data: [] as MessengerMessage[] }),
    inquiryIds.length > 0
      ? supabase
          .from('inquiries')
          .select('id, public_reference')
          .eq('firm_id', context.firm.id)
          .in('id', inquiryIds)
      : Promise.resolve({ data: [] as { id: string; public_reference: string }[] }),
    conversationIds.length > 0
      ? supabase
          .from('meta_messenger_reply_drafts')
          .select(
            'id, conversation_id, body, status, review_note, created_by, approved_by, failure_code, created_at, updated_at, sent_at, row_version',
          )
          .eq('firm_id', context.firm.id)
          .in('conversation_id', conversationIds)
          .order('updated_at', { ascending: false })
          .limit(500)
      : Promise.resolve({ data: [] as MessengerReplyRecord[] }),
  ]);

  const messagesByConversation = new Map<string, MessengerMessage[]>();
  for (const message of (messageRows ?? []) as MessengerMessage[]) {
    const messages = messagesByConversation.get(message.conversation_id) ?? [];
    messages.push(message);
    messagesByConversation.set(message.conversation_id, messages);
  }

  const repliesByConversation = new Map<string, MessengerReplyRecord[]>();
  for (const reply of (replyRows ?? []) as MessengerReplyRecord[]) {
    const replies = repliesByConversation.get(reply.conversation_id) ?? [];
    replies.push(reply);
    repliesByConversation.set(reply.conversation_id, replies);
  }

  const inquiryReferenceById = new Map<string, string>();
  for (const inquiry of inquiryRows ?? []) {
    inquiryReferenceById.set(inquiry.id, inquiry.public_reference);
  }

  const openCount = conversations.filter(
    (conversation) => !['converted', 'spam', 'closed'].includes(conversation.status),
  ).length;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-wide text-muted-foreground">Secretary Quick Desk</p>
          <h1 className="text-2xl font-bold">Messenger inquiries</h1>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
            Facebook messages appear here automatically after Meta verifies the webhook. Review what the sender actually provided before creating a formal inquiry or preparing an office reply.
          </p>
        </div>
        <div className="rounded-md border border-border bg-card px-4 py-3 text-sm">
          <span className="font-semibold">{openCount}</span> waiting for office action
        </div>
      </header>

      <div className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
        <p className="font-semibold">Privacy and authority reminder</p>
        <p className="mt-1">
          Do not ask people to send confidential documents through Messenger. Attachments are not filed or downloadable through this integration. Office replies must not promise representation or give legal advice; every draft requires recorded lawyer approval before sending.
        </p>
      </div>

      {conversations.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border px-5 py-10 text-center">
          <p className="font-semibold">No Messenger inquiries yet</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Once the Meta app, webhook, Page subscription and production secrets are configured, new messages will appear here.
          </p>
        </div>
      ) : (
        <ul className="space-y-6">
          {conversations.map((conversation) => {
            const messages = messagesByConversation.get(conversation.id) ?? [];
            const replies = repliesByConversation.get(conversation.id) ?? [];
            const existingReference = conversation.formal_inquiry_id
              ? inquiryReferenceById.get(conversation.formal_inquiry_id) ?? null
              : null;

            return (
              <li key={conversation.id} className="space-y-5 rounded-xl border border-border bg-card p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold">{conversation.display_label}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Last message {formatDate(conversation.last_message_at)} · {conversation.unread_count} unread
                    </p>
                  </div>
                  <div className="space-y-1 text-right text-sm">
                    <p className="font-semibold">{STATUS_LABELS[conversation.status]}</p>
                    <p className="text-muted-foreground">Consent: {CONSENT_LABELS[conversation.consent_status]}</p>
                  </div>
                </div>

                <section aria-label={`Messages from ${conversation.display_label}`} className="space-y-3">
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Conversation</h3>
                  {messages.length === 0 ? (
                    <p className="rounded-md bg-muted/40 p-3 text-sm text-muted-foreground">No readable message content was stored.</p>
                  ) : (
                    <ol className="space-y-2">
                      {messages.map((message) => (
                        <li
                          key={message.id}
                          className={`max-w-3xl rounded-lg px-4 py-3 text-sm ${
                            message.direction === 'outbound'
                              ? 'ml-auto bg-primary text-primary-foreground'
                              : 'bg-muted/60'
                          }`}
                        >
                          <p className="text-xs font-semibold uppercase tracking-wide opacity-75">
                            {message.direction === 'outbound' ? 'Office' : 'Messenger sender'} · {formatDate(message.provider_timestamp)}
                          </p>
                          {message.message_type === 'attachment' ? (
                            <p className="mt-1">Attachment received. It has not been filed or made available.</p>
                          ) : (
                            <p className="mt-1 whitespace-pre-wrap">{message.body || 'No message text.'}</p>
                          )}
                        </li>
                      ))}
                    </ol>
                  )}
                </section>

                <MessengerReplyPanel
                  conversationId={conversation.id}
                  replies={replies}
                  currentUserId={context.userId}
                  canApprove={canApproveReplies}
                />

                <div className="flex flex-wrap gap-3">
                  <Link
                    href="/dashboard/needs-review/new"
                    className="min-h-11 rounded-md border border-input px-4 py-2.5 text-sm font-semibold hover:bg-muted"
                  >
                    I’m not sure — send for checking
                  </Link>
                </div>

                <MessengerConversionForm
                  conversationId={conversation.id}
                  consentConfirmed={conversation.consent_status === 'confirmed'}
                  existingReference={existingReference}
                />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
