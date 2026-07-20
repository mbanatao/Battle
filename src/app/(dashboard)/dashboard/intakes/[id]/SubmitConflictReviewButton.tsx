'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { submitConflictReview } from '@/app/actions/intake-actions';

export function SubmitConflictReviewButton({ intakeId, disabled }: { intakeId: string, disabled: boolean }) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleProcess = () => {
    startTransition(async () => {
      const result = await submitConflictReview(intakeId);
      if (result.ok) {
        router.push('/dashboard');
      } else {
        alert(`Error: ${result.message}`);
      }
    });
  };

  return (
    <div>
      <p className="mb-4 text-sm text-muted-foreground">
        When all parties (especially adverse parties) and referral context are recorded, proceed to Conflict Check.
      </p>
      <button
        onClick={handleProcess}
        disabled={isPending || disabled}
        className="inline-flex w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 disabled:opacity-50"
      >
        {isPending ? 'Submitting...' : 'Proceed to Conflict Check'}
      </button>
    </div>
  );
}
