'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { convertMessengerConversationToInquiry } from '@/app/actions/meta-messenger-actions';

export function MessengerConversionForm({
  conversationId,
  consentConfirmed,
  existingReference,
}: {
  conversationId: string;
  consentConfirmed: boolean;
  existingReference: string | null;
}) {
  const idempotencyKey = useMemo(() => crypto.randomUUID(), []);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ reference: string; inquiryId: string } | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredContact, setPreferredContact] = useState<'email' | 'phone'>('phone');
  const [subject, setSubject] = useState('Messenger inquiry');
  const [message, setMessage] = useState('');

  if (existingReference) {
    return (
      <div className="rounded-md border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950">
        This conversation is already linked to formal inquiry <strong>{existingReference}</strong>.
        <div className="mt-3">
          <Link className="font-semibold underline" href="/dashboard/inquiries">
            Open inquiry list
          </Link>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="rounded-md border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950" role="status">
        Formal inquiry <strong>{success.reference}</strong> was created.
        <div className="mt-3">
          <Link className="font-semibold underline" href="/dashboard/inquiries">
            Open inquiry list
          </Link>
        </div>
      </div>
    );
  }

  if (!consentConfirmed) {
    return (
      <div className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
        <p className="font-semibold">Consent is not yet confirmed.</p>
        <p className="mt-1">
          Ask the sender to reply <strong>YES</strong> to the approved consent request. Do not create a formal inquiry by guessing or recording consent for them.
        </p>
      </div>
    );
  }

  function submit() {
    setError(null);
    startTransition(async () => {
      const result = await convertMessengerConversationToInquiry({
        conversationId,
        fullName,
        email,
        phone,
        preferredContact,
        subject,
        message,
        idempotencyKey,
      });

      if (!result.ok) {
        setError(result.message);
        return;
      }

      setSuccess({ reference: result.reference, inquiryId: result.inquiryId });
    });
  }

  return (
    <div className="space-y-4 rounded-lg border border-border bg-card p-5">
      <div>
        <p className="text-sm uppercase tracking-wide text-muted-foreground">Please check before saving</p>
        <h3 className="text-lg font-semibold">Convert to a formal inquiry</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Copy only details the sender actually provided. The original Messenger conversation remains preserved.
        </p>
      </div>

      {error ? (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <label className="space-y-1 text-sm font-medium">
          <span>Full name</span>
          <input
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            maxLength={150}
            autoComplete="name"
            className="min-h-12 w-full rounded-md border border-input bg-background px-3 py-2"
          />
        </label>

        <label className="space-y-1 text-sm font-medium">
          <span>Email address</span>
          <input
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            maxLength={254}
            type="email"
            autoComplete="email"
            className="min-h-12 w-full rounded-md border border-input bg-background px-3 py-2"
          />
        </label>

        <label className="space-y-1 text-sm font-medium">
          <span>Callback number</span>
          <input
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            maxLength={40}
            type="tel"
            autoComplete="tel"
            className="min-h-12 w-full rounded-md border border-input bg-background px-3 py-2"
          />
        </label>

        <label className="space-y-1 text-sm font-medium">
          <span>Preferred contact</span>
          <select
            value={preferredContact}
            onChange={(event) => setPreferredContact(event.target.value as 'email' | 'phone')}
            className="min-h-12 w-full rounded-md border border-input bg-background px-3 py-2"
          >
            <option value="phone">Phone</option>
            <option value="email">Email</option>
          </select>
        </label>
      </div>

      <label className="block space-y-1 text-sm font-medium">
        <span>Subject</span>
        <input
          value={subject}
          onChange={(event) => setSubject(event.target.value)}
          maxLength={200}
          className="min-h-12 w-full rounded-md border border-input bg-background px-3 py-2"
        />
      </label>

      <label className="block space-y-1 text-sm font-medium">
        <span>Brief general description</span>
        <textarea
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          maxLength={5000}
          rows={5}
          className="w-full rounded-md border border-input bg-background px-3 py-2"
          placeholder="Use the sender’s own general description. Do not add legal conclusions."
        />
      </label>

      <button
        type="button"
        disabled={isPending}
        onClick={submit}
        className="min-h-12 rounded-md bg-primary px-6 py-3 font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
      >
        {isPending ? 'Saving…' : 'Create formal inquiry'}
      </button>
    </div>
  );
}
