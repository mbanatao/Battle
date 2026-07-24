'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { createNeedsReview } from '@/app/actions/needs-review-actions';
import {
  NEEDS_REVIEW_REASON_LABELS,
  NEEDS_REVIEW_SOURCE_LABELS,
  needsReviewReasons,
  needsReviewSources,
  type NeedsReviewReason,
  type NeedsReviewSource,
} from '@/lib/validation/needs-review';

type ReviewerOption = { id: string; name: string };

export function NeedsReviewForm({ reviewers }: { reviewers: ReviewerOption[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Stable idempotency key for this submission so an accidental double-submit or
  // a network retry never creates two items.
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());

  const [stage, setStage] = useState<'edit' | 'review'>('edit');
  const [reason, setReason] = useState<NeedsReviewReason | ''>('');
  const [source, setSource] = useState<NeedsReviewSource>('other');
  const [note, setNote] = useState('');
  const [reviewerId, setReviewerId] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  function toReview(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (!reason) {
      setError('Please choose what you are unsure about.');
      return;
    }
    if (reason === 'other' && note.trim().length < 2) {
      setError('Please write briefly what you want checked.');
      return;
    }
    setStage('review');
  }

  function save() {
    setError(null);
    startTransition(async () => {
      const result = await createNeedsReview({
        sourceWorkflow: source,
        reason: reason as NeedsReviewReason,
        explanation: note.trim() || undefined,
        enteredSnapshot: { note: note.trim(), source },
        assignedReviewerId: reviewerId || undefined,
        idempotencyKey,
      });

      if (!result.ok) {
        setError(result.message);
        return;
      }

      setDone(result.message);
    });
  }

  function sendAnother() {
    setIdempotencyKey(crypto.randomUUID());
    setStage('edit');
    setReason('');
    setSource('other');
    setNote('');
    setReviewerId('');
    setDone(null);
    setError(null);
    router.refresh();
  }

  if (done) {
    return (
      <div className="space-y-4" role="status">
        <div className="border border-primary/40 bg-primary/10 px-4 py-4 text-base font-semibold">{done}</div>
        <button
          type="button"
          onClick={sendAnother}
          className="min-h-12 rounded-md bg-primary px-6 py-3 font-semibold text-primary-foreground hover:bg-primary/90"
        >
          Send another item
        </button>
      </div>
    );
  }

  if (stage === 'review') {
    const reviewerName = reviewers.find((r) => r.id === reviewerId)?.name ?? 'Office queue';
    return (
      <div className="space-y-6">
        <h2 className="text-lg font-semibold">Please check before saving</h2>
        <dl className="space-y-3 border border-border bg-muted/20 p-4 text-base">
          <div>
            <dt className="text-sm text-muted-foreground">What you are unsure about</dt>
            <dd className="font-semibold">{NEEDS_REVIEW_REASON_LABELS[reason as NeedsReviewReason]}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">Where it came from</dt>
            <dd className="font-semibold">{NEEDS_REVIEW_SOURCE_LABELS[source]}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">What you wrote down</dt>
            <dd className="whitespace-pre-wrap">{note.trim() || '(nothing written)'}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">Who should check it</dt>
            <dd className="font-semibold">{reviewerName}</dd>
          </div>
        </dl>

        {error ? (
          <div className="border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
            {error}
          </div>
        ) : null}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={save}
            disabled={isPending}
            className="min-h-12 rounded-md bg-primary px-6 py-3 font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {isPending ? 'Saving…' : 'Save and add to the office queue'}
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
      </div>
    );
  }

  return (
    <form onSubmit={toReview} className="space-y-6" aria-label="Send something for checking">
      <fieldset className="space-y-3">
        <legend className="text-base font-semibold">What are you unsure about?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {needsReviewReasons.map((value) => (
            <label
              key={value}
              className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-md border px-4 py-3 text-sm font-medium ${
                reason === value ? 'border-primary bg-primary/10' : 'border-input'
              }`}
            >
              <input
                type="radio"
                name="reason"
                value={value}
                checked={reason === value}
                onChange={() => setReason(value)}
                className="h-5 w-5"
              />
              {NEEDS_REVIEW_REASON_LABELS[value]}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="block space-y-2 text-sm font-medium">
        <span>Where did this come from?</span>
        <select
          value={source}
          onChange={(event) => setSource(event.target.value as NeedsReviewSource)}
          className="min-h-12 w-full rounded-md border border-input bg-background px-4 py-3"
        >
          {needsReviewSources.map((value) => (
            <option key={value} value={value}>
              {NEEDS_REVIEW_SOURCE_LABELS[value]}
            </option>
          ))}
        </select>
      </label>

      <label className="block space-y-2 text-sm font-medium">
        <span>Write down what you want checked{reason === 'other' ? ' (required)' : ' (optional)'}</span>
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          rows={4}
          maxLength={2000}
          placeholder="Write it in your own words. Do not record a legal decision here."
          className="w-full rounded-md border border-input bg-background px-4 py-3"
        />
      </label>

      <label className="block space-y-2 text-sm font-medium">
        <span>Who should check it?</span>
        <select
          value={reviewerId}
          onChange={(event) => setReviewerId(event.target.value)}
          className="min-h-12 w-full rounded-md border border-input bg-background px-4 py-3"
        >
          <option value="">Office queue (anyone available)</option>
          {reviewers.map((reviewer) => (
            <option key={reviewer.id} value={reviewer.id}>
              {reviewer.name}
            </option>
          ))}
        </select>
      </label>

      {error ? (
        <div className="border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
          {error}
        </div>
      ) : null}

      <button
        type="submit"
        className="min-h-12 rounded-md bg-primary px-6 py-3 font-semibold text-primary-foreground hover:bg-primary/90"
      >
        Please check this
      </button>
    </form>
  );
}
