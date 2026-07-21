// Recommendation lifecycle rules. These mirror the database triggers in
// migration 202607210018 so the UI and server actions can fail fast with
// friendly messages while the database remains the authoritative gate.

export const RECOMMENDATION_STATUSES = [
  'draft',
  'ready_for_review',
  'returned',
  'accepted',
  'superseded',
] as const;

export type RecommendationStatus = (typeof RECOMMENDATION_STATUSES)[number];

// Statuses an associate author may set. Everything else is a lawyer decision.
export const AUTHOR_STATUSES = ['draft', 'ready_for_review'] as const;

// Statuses only an authorized lawyer (partner and up) may set.
export const LAWYER_ONLY_STATUSES = ['returned', 'accepted', 'superseded'] as const;

export function isLawyerOnlyStatus(status: RecommendationStatus): boolean {
  return (LAWYER_ONLY_STATUSES as readonly string[]).includes(status);
}

// A recommendation in one of these states is locked to further edits.
export function isLockedStatus(status: RecommendationStatus): boolean {
  return status === 'accepted' || status === 'superseded';
}

const ALLOWED_TRANSITIONS: Record<RecommendationStatus, RecommendationStatus[]> = {
  draft: ['draft', 'ready_for_review', 'superseded'],
  ready_for_review: ['ready_for_review', 'returned', 'accepted', 'superseded', 'draft'],
  returned: ['returned', 'ready_for_review', 'draft', 'superseded'],
  accepted: ['superseded'],
  superseded: [],
};

export function recommendationTransitionAllowed(
  from: RecommendationStatus,
  to: RecommendationStatus,
): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export const RECOMMENDATION_STATUS_LABELS: Record<RecommendationStatus, string> = {
  draft: 'Draft',
  ready_for_review: 'Ready for Atty. Batalla',
  returned: 'Returned for Clarification',
  accepted: 'Accepted',
  superseded: 'Superseded',
};
