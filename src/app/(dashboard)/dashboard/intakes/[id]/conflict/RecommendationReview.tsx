'use client';

import { useState, useTransition } from 'react';
import { reviewRecommendation } from '@/app/actions/conflict-actions';

// Lawyer-only controls for accepting or returning Dan's recommendation. This is
// deliberately separate from the final conflict decision: accepting a
// recommendation never clears the conflict gate.
export function RecommendationReview({ intakeId }: { intakeId: string }) {
  const [isPending, startTransition] = useTransition();
  const [note, setNote] = useState('');

  const submit = (status: 'accepted' | 'returned') => {
    if (status === 'returned' && note.trim().length === 0) {
      alert('Please add a clarification note before returning the recommendation.');
      return;
    }
    startTransition(async () => {
      const result = await reviewRecommendation({ intakeId, status, note: note.trim() || undefined });
      if (!result.ok) {
        alert(result.message);
      }
    });
  };

  return (
    <div className="mt-4 border-t border-border pt-4">
      <p className="text-xs font-medium text-muted-foreground">Lawyer review of the recommendation</p>
      <textarea
        value={note}
        onChange={(event) => setNote(event.target.value)}
        className="mt-2 h-20 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
        placeholder="Optional note (required when returning for clarification)..."
      />
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          disabled={isPending}
          onClick={() => submit('accepted')}
          className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {isPending ? 'Saving...' : 'Accept Recommendation'}
        </button>
        <button
          type="button"
          disabled={isPending}
          onClick={() => submit('returned')}
          className="rounded-md border border-input px-4 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50"
        >
          Return for Clarification
        </button>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        Accepting the recommendation does not clear the conflict. The final decision remains yours alone.
      </p>
    </div>
  );
}
