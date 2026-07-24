'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { recordOfficeCall } from '@/app/actions/office-call-actions';
import type { OfficeCallPriority } from '@/lib/validation/office-call';
import { formatDraftSavedAt, useSafeDraft } from '@/lib/secretary/safe-draft';
import { NOT_LISTED_OWNER, type StaffOption } from '@/lib/secretary/office-staff';

function localDateTime(date: Date): string {
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 16);
}

function oneHourFromNow(): string {
  const date = new Date();
  date.setHours(date.getHours() + 1);
  return localDateTime(date);
}

type CallForm = {
  callerName: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  priority: OfficeCallPriority;
  callbackNeeded: boolean;
  callbackOwner: string;
  callbackForOther: string;
  callbackDueAt: string;
  receivedAt: string;
};

function emptyForm(): CallForm {
  return {
    callerName: '',
    phone: '',
    email: '',
    subject: '',
    message: '',
    priority: 'normal',
    callbackNeeded: false,
    callbackOwner: '',
    callbackForOther: '',
    callbackDueAt: oneHourFromNow(),
    receivedAt: localDateTime(new Date()),
  };
}

// The chosen owner is a name label (office_calls.callback_for is text). A staff
// pick returns that person's name; "not listed" uses the typed name.
function effectiveCallbackFor(form: CallForm): string {
  return (form.callbackOwner === NOT_LISTED_OWNER ? form.callbackForOther : form.callbackOwner).trim();
}

// The date/priority defaults are always present; a draft is only "worth keeping"
// when the secretary has actually written something.
function isEmptyCallForm(form: CallForm): boolean {
  return (
    form.callerName.trim() === '' &&
    form.phone.trim() === '' &&
    form.email.trim() === '' &&
    form.subject.trim() === '' &&
    form.message.trim() === '' &&
    form.callbackOwner === '' &&
    form.callbackForOther.trim() === '' &&
    !form.callbackNeeded
  );
}

function validate(form: CallForm): string | null {
  if (form.callerName.trim().length < 2) return 'Please write the caller’s name.';
  if (form.phone.trim().length < 3) return 'Please write the phone number.';
  if (form.subject.trim().length < 2) return 'Please write what the call is about.';
  if (form.message.trim().length < 1) return 'Please write the caller’s message.';
  if (form.callbackNeeded) {
    if (effectiveCallbackFor(form).length < 2) return 'Please choose or name who should return the call.';
    if (!form.callbackDueAt) return 'Please choose when the callback is due.';
  }
  return null;
}

export function RecordOfficeCallForm({ staff }: { staff: StaffOption[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [form, setForm] = useState<CallForm>(emptyForm);
  const [stage, setStage] = useState<'edit' | 'review'>('edit');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { restored, clearDraft, dismissRestored } = useSafeDraft<CallForm>({
    formId: 'office-call',
    scopeId: 'new',
    values: form,
    isEmpty: isEmptyCallForm,
  });

  function setField<K extends keyof CallForm>(key: K, value: CallForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function restoreDraft() {
    if (restored) setForm({ ...emptyForm(), ...restored.values });
    dismissRestored();
  }

  function reset() {
    setForm(emptyForm());
    setStage('edit');
    clearDraft();
  }

  function toReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);
    setError(null);
    const message = validate(form);
    if (message) {
      setError(message);
      return;
    }
    setStage('review');
  }

  function save() {
    setError(null);
    startTransition(async () => {
      const result = await recordOfficeCall({
        callerName: form.callerName,
        phone: form.phone,
        email: form.email || undefined,
        subject: form.subject,
        message: form.message,
        priority: form.priority,
        callbackNeeded: form.callbackNeeded,
        callbackFor: form.callbackNeeded ? effectiveCallbackFor(form) : undefined,
        callbackDueAt: form.callbackNeeded ? new Date(form.callbackDueAt).toISOString() : undefined,
        receivedAt: new Date(form.receivedAt).toISOString(),
      });

      if (!result.ok) {
        setError(result.message);
        setStage('edit');
        return;
      }

      setNotice(result.message);
      reset();
      router.refresh();
    });
  }

  const escalation = (
    <p className="text-sm">
      <Link href="/dashboard/needs-review/new" className="font-medium text-primary hover:underline">
        Not sure about this call? Send it for checking
      </Link>{' '}
      instead of guessing.
    </p>
  );

  if (stage === 'review') {
    return (
      <div className="space-y-6">
        <h2 className="text-lg font-semibold">Please check before saving</h2>
        <dl className="grid gap-3 border border-border bg-muted/20 p-4 text-base sm:grid-cols-2">
          <div><dt className="text-sm text-muted-foreground">Caller</dt><dd className="font-semibold">{form.callerName}</dd></div>
          <div><dt className="text-sm text-muted-foreground">Phone</dt><dd className="font-semibold">{form.phone}</dd></div>
          <div><dt className="text-sm text-muted-foreground">Email</dt><dd>{form.email || 'Not provided'}</dd></div>
          <div><dt className="text-sm text-muted-foreground">Priority</dt><dd className="capitalize">{form.priority}</dd></div>
          <div className="sm:col-span-2"><dt className="text-sm text-muted-foreground">About</dt><dd>{form.subject}</dd></div>
          <div className="sm:col-span-2"><dt className="text-sm text-muted-foreground">Message</dt><dd className="whitespace-pre-wrap">{form.message}</dd></div>
          {form.callbackNeeded && (
            <>
              <div><dt className="text-sm text-muted-foreground">Callback for</dt><dd className="font-semibold">{effectiveCallbackFor(form)}</dd></div>
              <div><dt className="text-sm text-muted-foreground">Callback due</dt><dd>{new Date(form.callbackDueAt).toLocaleString()}</dd></div>
            </>
          )}
        </dl>

        {error ? (
          <div className="border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">{error}</div>
        ) : null}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={save}
            disabled={isPending}
            className="min-h-12 rounded-md bg-primary px-6 py-3 font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {isPending ? 'Recording call…' : 'Record call'}
          </button>
          <button
            type="button"
            onClick={() => setStage('edit')}
            disabled={isPending}
            className="min-h-12 rounded-md border border-input px-6 py-3 font-semibold hover:bg-muted disabled:opacity-50"
          >
            Go back and change it
          </button>
        </div>
        {escalation}
      </div>
    );
  }

  return (
    <form onSubmit={toReview} className="space-y-6" aria-label="Record incoming call">
      {restored ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border border-primary/40 bg-primary/10 px-4 py-3 text-sm" role="status">
          <span>We kept what you were typing (saved {formatDraftSavedAt(restored.savedAt)}).</span>
          <span className="flex gap-2">
            <button type="button" onClick={restoreDraft} className="min-h-10 rounded-md bg-primary px-4 py-2 font-semibold text-primary-foreground hover:bg-primary/90">
              Restore it
            </button>
            <button type="button" onClick={() => { clearDraft(); }} className="min-h-10 rounded-md border border-input px-4 py-2 font-semibold hover:bg-muted">
              Start fresh
            </button>
          </span>
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <label className="space-y-2 text-sm font-medium">
          <span>Caller name</span>
          <input value={form.callerName} onChange={(event) => setField('callerName', event.target.value)} minLength={2} maxLength={150} autoComplete="name" className="min-h-12 w-full rounded-md border border-input bg-background px-4 py-3" required />
        </label>

        <label className="space-y-2 text-sm font-medium">
          <span>Phone number</span>
          <input value={form.phone} onChange={(event) => setField('phone', event.target.value)} minLength={3} maxLength={40} autoComplete="tel" inputMode="tel" className="min-h-12 w-full rounded-md border border-input bg-background px-4 py-3" required />
        </label>

        <label className="space-y-2 text-sm font-medium">
          <span>Email, if provided</span>
          <input type="email" value={form.email} onChange={(event) => setField('email', event.target.value)} maxLength={254} autoComplete="email" className="min-h-12 w-full rounded-md border border-input bg-background px-4 py-3" />
        </label>

        <label className="space-y-2 text-sm font-medium">
          <span>Call received</span>
          <input type="datetime-local" value={form.receivedAt} onChange={(event) => setField('receivedAt', event.target.value)} className="min-h-12 w-full rounded-md border border-input bg-background px-4 py-3" required />
        </label>

        <label className="space-y-2 text-sm font-medium md:col-span-2">
          <span>What is the call about?</span>
          <input value={form.subject} onChange={(event) => setField('subject', event.target.value)} minLength={2} maxLength={200} placeholder="Example: consultation follow-up or hearing schedule" className="min-h-12 w-full rounded-md border border-input bg-background px-4 py-3" required />
        </label>

        <label className="space-y-2 text-sm font-medium md:col-span-2">
          <span>Message</span>
          <textarea value={form.message} onChange={(event) => setField('message', event.target.value)} rows={5} maxLength={3000} placeholder="Write the caller's message in plain language. Do not make or record a legal decision here." className="w-full rounded-md border border-input bg-background px-4 py-3" required />
        </label>

        <fieldset className="space-y-3 border border-border p-4 md:col-span-2">
          <legend className="px-2 text-sm font-semibold">Urgency and callback</legend>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-2 text-sm font-medium">
              <span>Priority</span>
              <select value={form.priority} onChange={(event) => setField('priority', event.target.value as OfficeCallPriority)} className="min-h-12 w-full rounded-md border border-input bg-background px-4 py-3">
                <option value="normal">Normal</option>
                <option value="urgent">Urgent</option>
              </select>
            </label>

            <label className="flex min-h-12 items-center gap-3 border border-border bg-muted/20 px-4 py-3 text-sm font-semibold">
              <input type="checkbox" checked={form.callbackNeeded} onChange={(event) => setField('callbackNeeded', event.target.checked)} className="h-5 w-5" />
              Someone must return this call
            </label>
          </div>

          {form.callbackNeeded ? (
            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-2 text-sm font-medium">
                <span>Callback for</span>
                <select
                  value={form.callbackOwner}
                  onChange={(event) => setField('callbackOwner', event.target.value)}
                  className="min-h-12 w-full rounded-md border border-input bg-background px-4 py-3"
                  required
                >
                  <option value="">Choose who returns this call…</option>
                  {staff.map((person) => (
                    <option key={person.id} value={person.name}>{person.name}</option>
                  ))}
                  <option value={NOT_LISTED_OWNER}>Someone else (not listed)</option>
                </select>
              </label>

              <label className="space-y-2 text-sm font-medium">
                <span>Callback due</span>
                <input type="datetime-local" value={form.callbackDueAt} onChange={(event) => setField('callbackDueAt', event.target.value)} className="min-h-12 w-full rounded-md border border-input bg-background px-4 py-3" required />
              </label>

              {form.callbackOwner === NOT_LISTED_OWNER ? (
                <div className="space-y-2 md:col-span-2">
                  <label className="block space-y-2 text-sm font-medium">
                    <span>Name of the person</span>
                    <input value={form.callbackForOther} onChange={(event) => setField('callbackForOther', event.target.value)} minLength={2} maxLength={150} placeholder="Write the exact name" className="min-h-12 w-full rounded-md border border-input bg-background px-4 py-3" required />
                  </label>
                  <p className="text-xs text-muted-foreground">
                    Not sure who should handle it?{' '}
                    <Link href="/dashboard/needs-review/new" className="font-medium text-primary hover:underline">Send it for checking</Link>.
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}
        </fieldset>
      </div>

      {error ? (
        <div className="border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">{error}</div>
      ) : null}

      {notice ? (
        <div className="border border-primary/40 bg-primary/10 px-4 py-3 text-sm" role="status">{notice}</div>
      ) : null}

      <div className="space-y-3">
        <button type="submit" disabled={isPending} className="min-h-12 rounded-md bg-primary px-6 py-3 font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50">
          Please check this call
        </button>
        {escalation}
      </div>
    </form>
  );
}
