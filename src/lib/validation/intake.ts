// Intake status state machine. Mirrors the database trigger in migration
// 202607210020 so the UI and server actions can fail fast with friendly
// messages while the database remains the authoritative gate.
//
// This is the currently implemented subset of the target machine documented in
// docs/23_STATE_MACHINES_AND_NUMBERING.md. The richer documented states
// (triage, awaiting_information, conditional, deferred, engagement_pending,
// approved, ...) are not yet in the intake_status enum; expanding to them is a
// tracked product decision (see docs/19_DECISION_REGISTER.md).

export const INTAKE_STATUSES = [
  'pending',
  'conflict_review',
  'cleared',
  'rejected',
  'consultation_scheduled',
  'converted',
] as const;

export type IntakeStatus = (typeof INTAKE_STATUSES)[number];

// A recorded lawyer conflict decision concludes review, so cleared/rejected are
// reachable from either pending or conflict_review. Scheduling and conversion
// remain strictly ordered. rejected and converted are terminal.
const ALLOWED_TRANSITIONS: Record<IntakeStatus, IntakeStatus[]> = {
  pending: ['conflict_review', 'cleared', 'rejected'],
  conflict_review: ['cleared', 'rejected'],
  cleared: ['consultation_scheduled'],
  consultation_scheduled: ['converted'],
  rejected: [],
  converted: [],
};

export function intakeTransitionAllowed(from: IntakeStatus, to: IntakeStatus): boolean {
  if (from === to) return true;
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export const INTAKE_STATUS_LABELS: Record<IntakeStatus, string> = {
  pending: 'Pending',
  conflict_review: 'Conflict Review',
  cleared: 'Cleared',
  rejected: 'Rejected',
  consultation_scheduled: 'Consultation Scheduled',
  converted: 'Converted',
};
