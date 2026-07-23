import type { RecommendationStatus } from '@/lib/validation/recommendation';

/**
 * Atty. Batalla's actual decision queue.
 *
 * This surfaces real decision ITEMS, not counts. Each item is an intake that has
 * completed conflict review and carries Dan's (or another preparer's)
 * recommendation, and is now waiting for the lawyer's conflict decision. The
 * ordering is explainable — urgency, then how long it has waited — never an
 * opaque AI ranking. Authorship stays visibly separate from the decision.
 */

export type IntakeUrgency = 'standard' | 'high' | 'urgent';

export interface DecisionQueueSourceIntake {
  id: string;
  intake_reference: string;
  inquiry_id: string | null;
  owner_id: string | null;
  urgency: IntakeUrgency | null;
  created_at: string;
}

export interface DecisionQueueSourceInquiry {
  id: string;
  full_name: string;
  public_reference: string | null;
}

export interface DecisionQueueSourceRecommendation {
  intake_id: string;
  author_id: string | null;
  status: RecommendationStatus;
  updated_at: string;
}

export interface DecisionQueueSourceProfile {
  id: string;
  display_name: string | null;
}

export interface DecisionQueueItem {
  intakeId: string;
  reference: string;
  inquiryReference: string | null;
  clientName: string;
  decisionRequired: string;
  preparerName: string | null;
  recommendationStatus: RecommendationStatus | null;
  urgency: IntakeUrgency;
  waitingSince: string;
  waitedMs: number;
  nextOwner: string;
  reviewHref: string;
  printHref: string;
  folderState: string;
}

const URGENCY_RANK: Record<IntakeUrgency, number> = {
  urgent: 3,
  high: 2,
  standard: 1,
};

/** The lawyer is always the next owner of a pending decision. */
const NEXT_OWNER = 'Atty. Batalla';

/**
 * Assemble and order the decision queue from already-fetched rows. Pure and
 * deterministic so it can be unit-tested without a database.
 */
export function buildDecisionQueue(
  input: {
    intakes: DecisionQueueSourceIntake[];
    inquiries: DecisionQueueSourceInquiry[];
    recommendations: DecisionQueueSourceRecommendation[];
    profiles: DecisionQueueSourceProfile[];
  },
  now: Date = new Date(),
): DecisionQueueItem[] {
  const inquiryById = new Map(input.inquiries.map((row) => [row.id, row]));
  const profileById = new Map(input.profiles.map((row) => [row.id, row]));

  // Latest recommendation per intake (by updated_at).
  const latestRecByIntake = new Map<string, DecisionQueueSourceRecommendation>();
  for (const rec of input.recommendations) {
    const current = latestRecByIntake.get(rec.intake_id);
    if (!current || Date.parse(rec.updated_at) > Date.parse(current.updated_at)) {
      latestRecByIntake.set(rec.intake_id, rec);
    }
  }

  const nowMs = now.getTime();

  const items: DecisionQueueItem[] = input.intakes.map((intake) => {
    const inquiry = intake.inquiry_id ? inquiryById.get(intake.inquiry_id) : undefined;
    const rec = latestRecByIntake.get(intake.id);
    const preparer =
      rec?.author_id != null ? profileById.get(rec.author_id) : undefined;
    const owner = intake.owner_id != null ? profileById.get(intake.owner_id) : undefined;
    const urgency: IntakeUrgency = intake.urgency ?? 'standard';

    // Waiting starts when the recommendation was last submitted, else when the
    // intake was created.
    const waitingSince =
      rec && rec.status === 'ready_for_review' ? rec.updated_at : intake.created_at;

    const preparerName = preparer?.display_name ?? owner?.display_name ?? null;

    return {
      intakeId: intake.id,
      reference: intake.intake_reference,
      inquiryReference: inquiry?.public_reference ?? null,
      clientName: inquiry?.full_name ?? 'Prospective client',
      decisionRequired:
        rec && rec.status === 'ready_for_review'
          ? "Review the recommendation and record the conflict decision"
          : 'Review conflict check and record the decision',
      preparerName,
      recommendationStatus: rec?.status ?? null,
      urgency,
      waitingSince,
      waitedMs: Math.max(0, nowMs - Date.parse(waitingSince)),
      nextOwner: NEXT_OWNER,
      reviewHref: `/dashboard/intakes/${intake.id}/conflict`,
      printHref: `/dashboard/intakes/${intake.id}/print`,
      // Intakes precede matter/folder creation; folder state applies post-engagement.
      folderState: 'No physical folder until the matter is opened',
    };
  });

  // Explainable ordering: urgency first, then longest wait first.
  return items.sort((a, b) => {
    const rank = URGENCY_RANK[b.urgency] - URGENCY_RANK[a.urgency];
    if (rank !== 0) return rank;
    return b.waitedMs - a.waitedMs;
  });
}

/** Humanize a waiting duration for display (e.g. "3 days", "5 hours", "just now"). */
export function formatWaited(ms: number): string {
  const minutes = Math.floor(ms / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
  const days = Math.floor(hours / 24);
  return `${days} ${days === 1 ? 'day' : 'days'}`;
}
