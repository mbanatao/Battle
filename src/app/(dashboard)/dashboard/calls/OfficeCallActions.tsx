'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { updateOfficeCall } from '@/app/actions/office-call-actions';
import type { OfficeCallStatus } from '@/lib/validation/office-call';

function localDateTime(date: Date): string {
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 16);
}

function oneHourFromNow(): string {
  const date = new Date();
  date.setHours(date.getHours() + 1);
  return localDateTime(date);
}

export function OfficeCallActions({
  callId,
  status,
  callbackFor: initialCallbackFor,
  callbackDueAt: initialCallbackDueAt,
}: {
  callId: string;
  status: OfficeCallStatus;
  callbackFor: string | null;
  callbackDueAt: string | null;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [nextStatus, setNextStatus] = useState<'callback_needed' | 'completed' | 'no_action'>(
    status === 'callback_needed' ? 'completed' : 'callback_needed',
  );
  const [callbackFor, setCallbackFor] = useState(initialCallbackFor ?? '');
  const [callbackDueAt, setCallbackDueAt] = useState(
    initialCallbackDueAt
      ? localDateTime(new Date(initialCallbackDueAt))
      : oneHourFromNow(),
  );
  const [note, setNote] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const isCallback = nextStatus === 'callback_needed';

  const buttonLabel = useMemo(() => {
    if (nextStatus === 'callback_needed') return 'Save callback';
    if (nextStatus === 'completed') return 'Mark completed';
    return 'Close — no action';
  }, [nextStatus]);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);

    startTransition(async () => {
      const result = await updateOfficeCall({
        callId,
        status: nextStatus,
        callbackFor: isCallback ? callbackFor : undefined,
        callbackDueAt: isCallback ? new Date(callbackDueAt).toISOString() : undefined,
        note: note || undefined,
      });

      setMessage(result.message);
      if (result.ok) {
        setNote('');
        router.refresh();
      }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-3 border-t border-border pt-4" aria-label="Update call follow-up">
      <div className="grid gap-3 md:grid-cols-3">
        <label className="space-y-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          <span>Next action</span>
          <select
            value={nextStatus}
            onChange={(event) => setNextStatus(event.target.value as typeof nextStatus)}
            className="min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-normal normal-case tracking-normal text-foreground"
          >
            <option value="callback_needed">Callback needed</option>
            <option value="completed">Completed</option>
            <option value="no_action">No action needed</option>
          </select>
        </label>

        {isCallback ? (
          <>
            <label className="space-y-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <span>Callback for</span>
              <input
                value={callbackFor}
                onChange={(event) => setCallbackFor(event.target.value)}
                minLength={2}
                maxLength={150}
                className="min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-normal normal-case tracking-normal text-foreground"
                required
              />
            </label>
            <label className="space-y-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <span>Due</span>
              <input
                type="datetime-local"
                value={callbackDueAt}
                onChange={(event) => setCallbackDueAt(event.target.value)}
                className="min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-normal normal-case tracking-normal text-foreground"
                required
              />
            </label>
          </>
        ) : null}
      </div>

      <label className="block space-y-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        <span>Follow-up note</span>
        <input
          value={note}
          onChange={(event) => setNote(event.target.value)}
          maxLength={2000}
          placeholder="Optional: result of the callback or reason no action is needed"
          className="min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-normal normal-case tracking-normal text-foreground"
        />
      </label>

      {message ? (
        <p className="border border-border bg-muted/30 px-3 py-2 text-sm" role="status">
          {message}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        className="min-h-11 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isPending ? 'Saving…' : buttonLabel}
      </button>
    </form>
  );
}
