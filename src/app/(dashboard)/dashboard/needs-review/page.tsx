import Link from 'next/link';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import {
  NEEDS_REVIEW_REASON_LABELS,
  NEEDS_REVIEW_SOURCE_LABELS,
  NEEDS_REVIEW_STATUS_LABELS,
  isTerminalNeedsReviewStatus,
  type NeedsReviewReason,
  type NeedsReviewSource,
  type NeedsReviewStatus,
} from '@/lib/validation/needs-review';
import {
  canResolveLegalRole,
  canReviewRole,
  getFirmReviewers,
} from '@/lib/needs-review/reviewers';
import type { MembershipRole } from '@/types/domain';
import { NeedsReviewActions } from './NeedsReviewActions';

type NeedsReviewItem = {
  id: string;
  reason: NeedsReviewReason;
  source_workflow: NeedsReviewSource;
  status: NeedsReviewStatus;
  explanation: string | null;
  entered_snapshot: { note?: string } | null;
  assigned_reviewer_id: string | null;
  resolution: string | null;
  resolved_by: string | null;
  created_by: string;
  created_at: string;
  resolved_at: string | null;
  row_version: number;
};

export default async function NeedsReviewPage() {
  const context = await requireFirmContext();
  const supabase = await createClient();
  const role = context.membership.role as MembershipRole;
  const canReview = canReviewRole(role);
  const canResolveLegal = canResolveLegalRole(role);

  const [{ data: itemRows }, reviewers, { data: invitations }] = await Promise.all([
    supabase
      .from('needs_review_items')
      .select(
        'id, reason, source_workflow, status, explanation, entered_snapshot, assigned_reviewer_id, resolution, resolved_by, created_by, created_at, resolved_at, row_version',
      )
      .eq('firm_id', context.firm.id)
      .order('created_at', { ascending: false })
      .limit(200),
    getFirmReviewers(supabase, context.firm.id),
    supabase
      .from('firm_invitations')
      .select('accepted_by, display_name, email')
      .eq('firm_id', context.firm.id)
      .not('accepted_by', 'is', null),
  ]);

  const nameByUserId = new Map<string, string>();
  for (const invite of invitations ?? []) {
    if (invite.accepted_by) {
      nameByUserId.set(invite.accepted_by, invite.display_name || invite.email || '');
    }
  }
  function nameFor(userId: string | null): string {
    if (!userId) return 'Office queue';
    if (userId === context.userId) {
      return context.profile.display_name || context.userEmail || 'You';
    }
    return nameByUserId.get(userId) || `Office user ${userId.slice(0, 8)}`;
  }

  const items = (itemRows ?? []) as NeedsReviewItem[];
  const active = items.filter((item) => !isTerminalNeedsReviewStatus(item.status));
  const closed = items.filter((item) => isTerminalNeedsReviewStatus(item.status));

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-wide text-muted-foreground">Office queue</p>
          <h1 className="text-2xl font-bold">Needs Review</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Items the office flagged as uncertain. {canReview
              ? 'Check each one and record what was decided.'
              : 'A reviewer will check these and record the outcome.'}
          </p>
        </div>
        <Link
          href="/dashboard/needs-review/new"
          className="min-h-12 rounded-md bg-primary px-6 py-3 font-semibold text-primary-foreground hover:bg-primary/90"
        >
          Send something for checking
        </Link>
      </header>

      <section className="space-y-4" aria-label="Items waiting to be checked">
        <h2 className="text-lg font-semibold">Waiting to be checked ({active.length})</h2>
        {active.length === 0 ? (
          <p className="border border-dashed border-border px-4 py-6 text-sm text-muted-foreground">
            Nothing is waiting. When someone sends an item for checking, it appears here.
          </p>
        ) : (
          <ul className="space-y-4">
            {active.map((item) => (
              <li key={item.id} className="rounded-lg border border-border bg-card p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
                    {NEEDS_REVIEW_STATUS_LABELS[item.status]}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    From {NEEDS_REVIEW_SOURCE_LABELS[item.source_workflow]} · {new Date(item.created_at).toLocaleString()}
                  </span>
                </div>
                <p className="mt-3 text-base font-semibold">{NEEDS_REVIEW_REASON_LABELS[item.reason]}</p>
                {(item.entered_snapshot?.note || item.explanation) && (
                  <p className="mt-1 whitespace-pre-wrap rounded bg-muted/40 p-3 text-sm">
                    {item.entered_snapshot?.note || item.explanation}
                  </p>
                )}
                <p className="mt-2 text-xs text-muted-foreground">
                  Raised by {nameFor(item.created_by)} · Assigned to {nameFor(item.assigned_reviewer_id)}
                </p>
                <NeedsReviewActions
                  itemId={item.id}
                  status={item.status}
                  rowVersion={item.row_version}
                  reason={item.reason}
                  reviewers={reviewers}
                  canReview={canReview}
                  canResolveLegal={canResolveLegal}
                  isCreator={item.created_by === context.userId}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      {closed.length > 0 && (
        <section className="space-y-3" aria-label="Recently closed items">
          <h2 className="text-lg font-semibold">Recently closed</h2>
          <ul className="space-y-2">
            {closed.slice(0, 25).map((item) => (
              <li key={item.id} className="rounded-md border border-border px-4 py-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">{NEEDS_REVIEW_REASON_LABELS[item.reason]}</span>
                  <span className="text-xs text-muted-foreground">{NEEDS_REVIEW_STATUS_LABELS[item.status]}</span>
                </div>
                {item.resolution && (
                  <p className="mt-1 text-muted-foreground">
                    {item.resolution} — {nameFor(item.resolved_by)}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
