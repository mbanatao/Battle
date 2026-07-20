'use client';

import { useTransition } from 'react';
import { executeConflictSearch } from '@/app/actions/conflict-actions';

export function ExecuteSearchButton({ intakeId }: { intakeId: string }) {
  const [isPending, startTransition] = useTransition();

  const handleRun = () => {
    startTransition(async () => {
      const res = await executeConflictSearch(intakeId);
      if (!res.ok) {
        alert(res.message);
      }
    });
  };

  return (
    <button
      onClick={handleRun}
      disabled={isPending}
      className="rounded bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground shadow-sm hover:bg-secondary/80 disabled:opacity-50"
    >
      {isPending ? 'Searching...' : 'Run Search'}
    </button>
  );
}
