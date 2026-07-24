import Link from 'next/link';
import { Clock, FileText, Printer, ShieldQuestion, User } from 'lucide-react';
import { RECOMMENDATION_STATUS_LABELS } from '@/lib/validation/recommendation';
import {
  formatWaited,
  type DecisionQueueItem,
  type IntakeUrgency,
} from '@/lib/dashboard/decision-queue';
import { cn } from '@/lib/utils';

const urgencyStyle: Record<IntakeUrgency, string> = {
  urgent: 'border-red-500/50 bg-red-500/10 text-red-200',
  high: 'border-amber-500/50 bg-amber-500/10 text-amber-100',
  standard: 'border-border bg-background/60 text-muted-foreground',
};

const urgencyLabel: Record<IntakeUrgency, string> = {
  urgent: 'Urgent',
  high: 'High',
  standard: 'Standard',
};

/**
 * Renders Atty. Batalla's decision queue: actual decision items, each showing
 * who is waiting, what decision is required, who prepared it, urgency, how long
 * it has waited, folder state and the next owner — with Open Review and Print
 * Packet actions. Preparer authorship is shown separately from the decision.
 */
export function DecisionQueue({ items }: { items: DecisionQueueItem[] }) {
  return (
    <section className="mt-8" aria-labelledby="decision-queue-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Your decisions</p>
          <h2 id="decision-queue-heading" className="mt-2 text-3xl font-semibold">
            Waiting for your decision
          </h2>
        </div>
        <p className="max-w-xl text-sm leading-6 text-muted-foreground">
          Ordered by urgency, then by how long each item has waited. A preparer&apos;s recommendation is
          shown for your review; the decision remains yours.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="mt-5 border border-border bg-card px-6 py-8 text-sm leading-6 text-muted-foreground">
          Nothing is waiting for your decision right now. New items appear here once conflict review is
          complete and a recommendation is ready.
        </div>
      ) : (
        <ul className="mt-5 grid gap-4">
          {items.map((item) => (
            <li key={item.intakeId} className="border border-border bg-card p-5 md:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-xl font-semibold">{item.clientName}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {item.reference}
                    {item.inquiryReference ? ` · ${item.inquiryReference}` : ''}
                  </p>
                </div>
                <span
                  className={cn(
                    'shrink-0 border px-2.5 py-1 text-xs font-semibold uppercase tracking-wide',
                    urgencyStyle[item.urgency],
                  )}
                >
                  {urgencyLabel[item.urgency]}
                </span>
              </div>

              <div className="mt-4 flex items-start gap-2 border-l-2 border-primary/70 bg-background/50 px-4 py-3">
                <ShieldQuestion className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                <p className="text-sm font-medium">{item.decisionRequired}</p>
              </div>

              <dl className="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <div className="flex items-start gap-2">
                  <User className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted-foreground">Prepared by</dt>
                    <dd className="mt-0.5 font-medium">{item.preparerName ?? 'Unassigned'}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <FileText className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted-foreground">Recommendation</dt>
                    <dd className="mt-0.5 font-medium">
                      {item.recommendationStatus
                        ? RECOMMENDATION_STATUS_LABELS[item.recommendationStatus]
                        : 'None yet'}
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted-foreground">Waiting</dt>
                    <dd className="mt-0.5 font-medium">{formatWaited(item.waitedMs)}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <User className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted-foreground">Next owner</dt>
                    <dd className="mt-0.5 font-medium">{item.nextOwner}</dd>
                  </div>
                </div>
              </dl>

              <p className="mt-3 text-xs text-muted-foreground">{item.folderState}</p>

              <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                <Link
                  href={item.reviewHref}
                  className="inline-flex items-center justify-center gap-2 border border-primary bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Open Review
                </Link>
                <Link
                  href={item.printHref}
                  className="inline-flex items-center justify-center gap-2 border border-border px-4 py-2.5 text-sm font-semibold transition hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  Print Packet
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
