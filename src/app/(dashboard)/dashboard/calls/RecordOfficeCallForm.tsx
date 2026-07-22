'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { recordOfficeCall } from '@/app/actions/office-call-actions';
import type { OfficeCallPriority } from '@/lib/validation/office-call';

function localDateTime(date: Date): string {
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 16);
}

function oneHourFromNow(): string {
  const date = new Date();
  date.setHours(date.getHours() + 1);
  return localDateTime(date);
}

export function RecordOfficeCallForm() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [callerName, setCallerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [priority, setPriority] = useState<OfficeCallPriority>('normal');
  const [callbackNeeded, setCallbackNeeded] = useState(false);
  const [callbackFor, setCallbackFor] = useState('');
  const [callbackDueAt, setCallbackDueAt] = useState(oneHourFromNow());
  const [receivedAt, setReceivedAt] = useState(localDateTime(new Date()));
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setCallerName('');
    setPhone('');
    setEmail('');
    setSubject('');
    setMessage('');
    setPriority('normal');
    setCallbackNeeded(false);
    setCallbackFor('');
    setCallbackDueAt(oneHourFromNow());
    setReceivedAt(localDateTime(new Date()));
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);
    setError(null);

    startTransition(async () => {
      const result = await recordOfficeCall({
        callerName,
        phone,
        email: email || undefined,
        subject,
        message,
        priority,
        callbackNeeded,
        callbackFor: callbackNeeded ? callbackFor : undefined,
        callbackDueAt: callbackNeeded
          ? new Date(callbackDueAt).toISOString()
          : undefined,
        receivedAt: new Date(receivedAt).toISOString(),
      });

      if (!result.ok) {
        setError(result.message);
        return;
      }

      setNotice(result.message);
      reset();
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="space-y-6" aria-label="Record incoming call">
      <div className="grid gap-4 md:grid-cols-2">
        <label className="space-y-2 text-sm font-medium">
          <span>Caller name</span>
          <input
            value={callerName}
            onChange={(event) => setCallerName(event.target.value)}
            minLength={2}
            maxLength={150}
            autoComplete="name"
            className="min-h-12 w-full rounded-md border border-input bg-background px-4 py-3"
            required
          />
        </label>

        <label className="space-y-2 text-sm font-medium">
          <span>Phone number</span>
          <input
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            minLength={3}
            maxLength={40}
            autoComplete="tel"
            inputMode="tel"
            className="min-h-12 w-full rounded-md border border-input bg-background px-4 py-3"
            required
          />
        </label>

        <label className="space-y-2 text-sm font-medium">
          <span>Email, if provided</span>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            maxLength={254}
            autoComplete="email"
            className="min-h-12 w-full rounded-md border border-input bg-background px-4 py-3"
          />
        </label>

        <label className="space-y-2 text-sm font-medium">
          <span>Call received</span>
          <input
            type="datetime-local"
            value={receivedAt}
            onChange={(event) => setReceivedAt(event.target.value)}
            className="min-h-12 w-full rounded-md border border-input bg-background px-4 py-3"
            required
          />
        </label>

        <label className="space-y-2 text-sm font-medium md:col-span-2">
          <span>What is the call about?</span>
          <input
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            minLength={2}
            maxLength={200}
            placeholder="Example: consultation follow-up or hearing schedule"
            className="min-h-12 w-full rounded-md border border-input bg-background px-4 py-3"
            required
          />
        </label>

        <label className="space-y-2 text-sm font-medium md:col-span-2">
          <span>Message</span>
          <textarea
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            rows={5}
            maxLength={3000}
            placeholder="Write the caller's message in plain language. Do not make or record a legal decision here."
            className="w-full rounded-md border border-input bg-background px-4 py-3"
            required
          />
        </label>

        <fieldset className="space-y-3 border border-border p-4 md:col-span-2">
          <legend className="px-2 text-sm font-semibold">Urgency and callback</legend>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-2 text-sm font-medium">
              <span>Priority</span>
              <select
                value={priority}
                onChange={(event) => setPriority(event.target.value as OfficeCallPriority)}
                className="min-h-12 w-full rounded-md border border-input bg-background px-4 py-3"
              >
                <option value="normal">Normal</option>
                <option value="urgent">Urgent</option>
              </select>
            </label>

            <label className="flex min-h-12 items-center gap-3 border border-border bg-muted/20 px-4 py-3 text-sm font-semibold">
              <input
                type="checkbox"
                checked={callbackNeeded}
                onChange={(event) => setCallbackNeeded(event.target.checked)}
                className="h-5 w-5"
              />
              Someone must return this call
            </label>
          </div>

          {callbackNeeded ? (
            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-2 text-sm font-medium">
                <span>Callback for</span>
                <input
                  value={callbackFor}
                  onChange={(event) => setCallbackFor(event.target.value)}
                  minLength={2}
                  maxLength={150}
                  placeholder="Atty. Batalla, Dan or another named person"
                  className="min-h-12 w-full rounded-md border border-input bg-background px-4 py-3"
                  required
                />
              </label>

              <label className="space-y-2 text-sm font-medium">
                <span>Callback due</span>
                <input
                  type="datetime-local"
                  value={callbackDueAt}
                  onChange={(event) => setCallbackDueAt(event.target.value)}
                  className="min-h-12 w-full rounded-md border border-input bg-background px-4 py-3"
                  required
                />
              </label>
            </div>
          ) : null}
        </fieldset>
      </div>

      {error ? (
        <div className="border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
          {error}
        </div>
      ) : null}

      {notice ? (
        <div className="border border-primary/40 bg-primary/10 px-4 py-3 text-sm" role="status">
          {notice}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        className="min-h-12 rounded-md bg-primary px-6 py-3 font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isPending ? 'Recording call…' : 'Record call'}
      </button>
    </form>
  );
}
