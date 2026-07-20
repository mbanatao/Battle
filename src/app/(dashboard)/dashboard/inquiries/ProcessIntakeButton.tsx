'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { convertInquiryToIntake } from '@/app/actions/intake-actions';

export function ProcessIntakeButton({ inquiryId, status }: { inquiryId: string, status: string }) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  if (status !== 'new' && status !== 'reviewing') {
    return null;
  }

  const handleProcess = () => {
    startTransition(async () => {
      const result = await convertInquiryToIntake(inquiryId);
      if (result.ok && result.intakeId) {
        router.push(`/dashboard/intakes/${result.intakeId}`);
      } else {
        alert(`Error: ${result.message}`);
      }
    });
  };

  return (
    <button
      onClick={handleProcess}
      disabled={isPending}
      className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 disabled:opacity-50"
    >
      {isPending ? 'Processing...' : 'Process Intake'}
    </button>
  );
}
