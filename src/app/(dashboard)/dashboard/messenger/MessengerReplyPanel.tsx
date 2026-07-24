'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  approveMessengerReply,
  cancelMessengerReply,
  createMessengerReplyDraft,
  returnMessengerReply,
  sendApprovedMessengerReply,
  submitMessengerReplyForApproval,
  updateMessengerReplyDraft,
} from '@/app/actions/meta-messenger-reply-actions';

export type MessengerReplyStatus =
  | 'draft'
  | 'pending_approval'
  | 'returned'
  | 'approved'
  | 'sending'
  | 'sent'
  | 'failed'
  | 'cancelled';

export interface MessengerReplyRecord {
  id: string;
  conversation_id: string;
  body: string;
  status: MessengerReplyStatus;
  review_note: string | null;
  created_by: string;
  approved_by: string | null;
  failure_code: string | null;
  created_at: string;
  updated_at: string;
  sent_at: string | null;
  row_version: number;
}

const STATUS_LABELS: Record<MessengerReplyStatus, string> = {
  draft: 'Draft',
  pending_approval: 'Waiting for lawyer approval',
  returned: 'Returned for changes',
  approved: 'Approved — ready to send',
  sending: 'Sending',
  sent: 'Sent',
  failed: 'Send failed — review again',
  cancelled: 'Cancelled',
};

type ActionResult = { ok: boolean; message: string };

function ReplyCard({
  reply,
  currentUserId,
  canApprove,
}: {
  reply: MessengerReplyRecord;
  currentUserId: string;
  canApprove: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [body, setBody] = useState(reply.body);
  const [returnNote, setReturnNote] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const isAuthor = reply.created_by === currentUserId;
  const editable = isAuthor && ['draft', 'returned', 'failed'].includes(reply.status);

  function run(action: () => Promise<ActionResult>) {
    setNotice(null);
    startTransition(async () => {
      const result = await action();
      setNotice(result.message);
      if (result.ok) router.refresh();
    });
  }

  return (
    <li className="space-y-3 rounded-lg border border-border bg-background/60 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-semibold">{STATUS_LABELS[reply.status]}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {isAuthor ? 'Written by you' : 'Written by an office colleague'}
            {reply.approved_by ? ' · Lawyer approval recorded' : ''}
          </p>
        </div>
        <p className="text-xs text-muted-foreground">Version {reply.row_version}</p>
      </div>

      {reply.review_note ? (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
          <p className="font-semibold">Lawyer’s instructions</p>
          <p className="mt-1 whitespace-pre-wrap">{reply.review_note}</p>
        </div>
      ) : null}

      {editable ? (
        <textarea
          value={body}
          onChange={(event) => setBody(event.target.value)}
          rows={5}
          maxLength={2000}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          aria-label="Messenger reply draft"
        />
      ) : (
        <p className="whitespace-pre-wrap rounded-md bg-muted/50 p-3 text-sm">{reply.body}</p>
      )}

      {reply.status === 'failed' ? (
        <p className="text-sm text-destructive">
          Facebook did not accept this reply. Review the wording and submit it again for approval.
        </p>
      ) : null}

      {notice ? (
        <p
          className={`rounded-md px-3 py-2 text-sm ${notice.toLowerCase().includes('could not') || notice.toLowerCase().includes('not authorized') || notice.toLowerCase().includes('must') ? 'bg-destructive/10 text-destructive' : 'bg-muted text-foreground'}`}
          role="status"
        >
          {notice}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {editable ? (
          <>
            <button
              type="button"
              disabled={isPending || body.trim().length < 2 || body === reply.body}
              onClick={() =>
                run(() =>
                  updateMessengerReplyDraft({
                    replyId: reply.id,
                    body,
                    expectedRowVersion: reply.row_version,
                  }),
                )
              }
              className="min-h-10 rounded-md border border-input px-4 py-2 text-sm font-semibold hover:bg-muted disabled:opacity-50"
            >
              Save changes
            </button>
            <button
              type="button"
              disabled={isPending || body !== reply.body}
              onClick={() =>
                run(() =>
                  submitMessengerReplyForApproval({
                    replyId: reply.id,
                    expectedRowVersion: reply.row_version,
                  }),
                )
              }
              className="min-h-10 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              Send for lawyer approval
            </button>
          </>
        ) : null}

        {reply.status === 'pending_approval' && canApprove ? (
          <>
            <button
              type="button"
              disabled={isPending}
              onClick={() =>
                run(() =>
                  approveMessengerReply({
                    replyId: reply.id,
                    expectedRowVersion: reply.row_version,
                  }),
                )
              }
              className="min-h-10 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              Approve reply
            </button>
            <input
              value={returnNote}
              onChange={(event) => setReturnNote(event.target.value)}
              maxLength={2000}
              placeholder="What should be changed?"
              className="min-h-10 min-w-64 flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
            <button
              type="button"
              disabled={isPending || returnNote.trim().length < 2}
              onClick={() =>
                run(() =>
                  returnMessengerReply({
                    replyId: reply.id,
                    note: returnNote,
                    expectedRowVersion: reply.row_version,
                  }),
                )
              }
              className="min-h-10 rounded-md border border-input px-4 py-2 text-sm font-semibold hover:bg-muted disabled:opacity-50"
            >
              Return for changes
            </button>
          </>
        ) : null}

        {reply.status === 'approved' ? (
          <button
            type="button"
            disabled={isPending}
            onClick={() =>
              run(() =>
                sendApprovedMessengerReply({
                  replyId: reply.id,
                  expectedRowVersion: reply.row_version,
                }),
              )
            }
            className="min-h-10 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            Send approved reply
          </button>
        ) : null}

        {(isAuthor || canApprove) && !['sending', 'sent', 'cancelled'].includes(reply.status) ? (
          <button
            type="button"
            disabled={isPending}
            onClick={() =>
              run(() =>
                cancelMessengerReply({
                  replyId: reply.id,
                  expectedRowVersion: reply.row_version,
                }),
              )
            }
            className="min-h-10 rounded-md border border-destructive/40 px-4 py-2 text-sm font-semibold text-destructive hover:bg-destructive/10 disabled:opacity-50"
          >
            Cancel reply
          </button>
        ) : null}
      </div>
    </li>
  );
}

export function MessengerReplyPanel({
  conversationId,
  replies,
  currentUserId,
  canApprove,
}: {
  conversationId: string;
  replies: MessengerReplyRecord[];
  currentUserId: string;
  canApprove: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [body, setBody] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const [notice, setNotice] = useState<string | null>(null);

  function saveDraft() {
    setNotice(null);
    startTransition(async () => {
      const result = await createMessengerReplyDraft({
        conversationId,
        body,
        idempotencyKey,
      });
      setNotice(result.message);
      if (result.ok) {
        setBody('');
        setReviewing(false);
        setIdempotencyKey(crypto.randomUUID());
        router.refresh();
      }
    });
  }

  return (
    <section className="space-y-4 border-t border-border pt-5" aria-label="Office Messenger replies">
      <div>
        <h3 className="text-base font-semibold">Office reply</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Write an administrative response only. A reply is never sent directly from this box: it must be saved, submitted and approved first.
        </p>
      </div>

      {replies.length > 0 ? (
        <ul className="space-y-3">
          {replies.map((reply) => (
            <ReplyCard
              key={reply.id}
              reply={reply}
              currentUserId={currentUserId}
              canApprove={canApprove}
            />
          ))}
        </ul>
      ) : null}

      <div className="space-y-3 rounded-lg border border-dashed border-border p-4">
        {!reviewing ? (
          <>
            <label className="block space-y-2 text-sm font-medium">
              <span>Write a new reply</span>
              <textarea
                value={body}
                onChange={(event) => setBody(event.target.value)}
                rows={5}
                maxLength={2000}
                placeholder="Example: Thank you. The office received your message and will call you after the inquiry is reviewed."
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </label>
            <button
              type="button"
              disabled={body.trim().length < 2}
              onClick={() => setReviewing(true)}
              className="min-h-11 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              Please check reply
            </button>
          </>
        ) : (
          <>
            <div className="rounded-md bg-muted/50 p-4">
              <p className="text-sm font-semibold">Please check before saving</p>
              <p className="mt-2 whitespace-pre-wrap text-sm">{body.trim()}</p>
            </div>
            <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
              Do not promise legal representation, give legal advice, request confidential documents or claim that a lawyer has accepted the matter.
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={isPending}
                onClick={() => setReviewing(false)}
                className="min-h-11 rounded-md border border-input px-5 py-2.5 text-sm font-semibold hover:bg-muted"
              >
                Go back and edit
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={saveDraft}
                className="min-h-11 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
              >
                {isPending ? 'Saving…' : 'Save reply draft'}
              </button>
            </div>
          </>
        )}

        {notice ? <p className="rounded-md bg-muted px-3 py-2 text-sm" role="status">{notice}</p> : null}
      </div>
    </section>
  );
}
