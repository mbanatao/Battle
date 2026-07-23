import Link from 'next/link';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import { getFirmReviewers } from '@/lib/needs-review/reviewers';
import { NeedsReviewForm } from '../NeedsReviewForm';

export default async function NewNeedsReviewPage() {
  const context = await requireFirmContext();
  const supabase = await createClient();
  const reviewers = await getFirmReviewers(supabase, context.firm.id);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link href="/dashboard/needs-review" className="text-sm text-muted-foreground hover:underline">
          ← Back to Needs Review
        </Link>
        <h1 className="mt-2 text-2xl font-bold">I&apos;m not sure — send this for checking</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          It is always safe to ask. Write down what you are unsure about, check it, then send it to the office queue.
          You are not making a legal decision.
        </p>
      </div>

      <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
        <NeedsReviewForm reviewers={reviewers} />
      </div>
    </div>
  );
}
