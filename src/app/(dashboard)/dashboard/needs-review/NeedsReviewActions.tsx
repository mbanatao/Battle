'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  assignNeedsReview,
  cancelNeedsReview,
  resolveNeedsReview,
  startNeedsReview,
} from '@/app/actions/needs-review-actions';
import type { NeedsReviewReason, NeedsReviewStatus } from '@/lib/validation/needs-review';

type ReviewerOption = { id: string; name: string };

export function NeedsReviewActions({
  itemId,
  status,
  rowVersion,
  reason,
  reviewers,
  canReview,
  canResolveLegal,
  isCreator,
}: {
  itemId: string;
  status: NeedsReviewStatus;
  rowVersion: number;
  reason: NeedsReviewReason;
  reviewers: ReviewerOption[];
  canReview: boolean;
  canResolveLegal: boolean;
  isCreator: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [reviewerId, setReviewerId] = useState('');
  const [resolution, setResolution] = useState('');
  const [cancelNote, setCancelNote] = useState('');

  const legalBlocked = reason === 'legal_question' && !canResolveLegal;

  function run(action: () => Promise<{ ok: boolean; message: string }>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        setError(result.message);
        return;
      }
      router.refresh();
    });
  }

  if (status === 'resolved' || status === 'cancelled') return null;

  return (
    <div className="space-y-3 border-t border-border pt-3">
      {error ? (
        <div className="border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
          {error}
        </div>
      ) : null}

      {canReview ? (
        <>
          <div className="flex flex-wrap items-end gap-2">
            <label className="flex-1 space-y-1 text-xs font-medium">
              <span>Assign to</span>
              <select
                value={reviewerId}
                onChange={(event) => setReviewerId(event.target.value)}
                className="min-h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="">Choose a reviewer…</option>
                {reviewers.map((reviewer) => (
                  <option key={reviewer.id} value={reviewer.id}>
                    {reviewer.name}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              disabled={isPending || !reviewerId}
              onClick={() => run(() => assignNeedsReview({ itemId, reviewerId, expectedRowVersion: rowVersion }))}
              className="min-h-10 rounded-md border border-input px-4 py-2 text-sm font-semibold hover:bg-muted disabled:opacity-50"
            >
              Assign
            </button>
            {(status === 'open' || status === 'assigned') && (
              <button
                type="button"
                disabled={isPending}
                onClick={() => run(() => startNeedsReview({ itemId, expectedRowVersion: rowVersion }))}
                className="min-h-10 rounded-md border border-input px-4 py-2 text-sm font-semibold hover:bg-muted disabled:opacity-50"
              >
                Start checking
              </button>
            )}
          </div>

          {legalBlocked ? (
            <p className="text-sm text-muted-foreground">
              This is a legal question. Only an authorized lawyer can record the outcome.
            </p>
          ) : (
            <div className="space-y-2">
              <textarea
                value={resolution}
                onChange={(event) => setResolution(event.target.value)}
                rows={2}
                maxLength={2000}
                placeholder="What was decided?"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
              <button
                type="button"
                disabled={isPending || resolution.trim().length < 2}
                onClick={() =>
                  run(() => resolveNeedsReview({ itemId, resolution: resolution.trim(), expectedRowVersion: rowVersion }))
                }
                className="min-h-10 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
              >
                Mark sorted out
              </button>
            </div>
          )}
        </>
      ) : null}

      {(canReview || isCreator) && (
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex-1 space-y-1 text-xs font-medium">
            <span>Cancel reason</span>
            <input
              value={cancelNote}
              onChange={(event) => setCancelNote(event.target.value)}
              maxLength={2000}
              placeholder="Why is this no longer needed?"
              className="min-h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
          </label>
          <button
            type="button"
            disabled={isPending || cancelNote.trim().length < 2}
            onClick={() => run(() => cancelNeedsReview({ itemId, note: cancelNote.trim(), expectedRowVersion: rowVersion }))}
            className="min-h-10 rounded-md border border-destructive/40 px-4 py-2 text-sm font-semibold text-destructive hover:bg-destructive/10 disabled:opacity-50"
          >
            Cancel item
          </button>
        </div>
      )}
    </div>
  );
}
