'use client';

import { useState, useTransition } from 'react';
import { saveRecommendation } from '@/app/actions/conflict-actions';

type RecommendationStatus = 'draft' | 'ready_for_review';

export function RecommendationForm({
  intakeId,
  initialContent,
  initialStatus,
}: {
  intakeId: string;
  initialContent: string;
  initialStatus: string;
}) {
  const [isPending, startTransition] = useTransition();
  const [content, setContent] = useState(initialContent);
  const [status, setStatus] = useState<RecommendationStatus>(
    initialStatus === 'draft' ? 'draft' : 'ready_for_review',
  );

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    startTransition(async () => {
      const result = await saveRecommendation({ intakeId, content, status });
      if (!result.ok) {
        alert(result.message);
      }
    });
  };

  return (
    <form onSubmit={handleSave} className="mt-4 border-t border-border pt-4">
      <div className="grid gap-3">
        <div>
          <label className="text-xs font-medium text-muted-foreground">Draft Recommendation</label>
          <textarea
            required
            value={content}
            onChange={(event) => setContent(event.target.value)}
            className="mt-1 h-32 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            placeholder="Type your analysis and recommendation here..."
          />
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground">Status</label>
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value as RecommendationStatus)}
            className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            <option value="draft">Draft</option>
            <option value="ready_for_review">Ready for Atty. Batalla</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={isPending || !content}
          className="mt-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          {isPending ? 'Saving...' : 'Save Recommendation'}
        </button>
      </div>
    </form>
  );
}
