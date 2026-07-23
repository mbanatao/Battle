import { z } from 'zod';

export const needsReviewStatuses = [
  'open',
  'assigned',
  'in_review',
  'resolved',
  'cancelled',
] as const;

export const needsReviewReasons = [
  'possible_duplicate',
  'unclear_matter_number',
  'paper_digital_mismatch',
  'legal_question',
  'unknown_callback_owner',
  'uncertain_urgency',
  'uncertain_document_classification',
  'other',
] as const;

export const needsReviewSources = [
  'new_client',
  'messenger',
  'call',
  'schedule',
  'scan',
  'folder',
  'matter',
  'other',
] as const;

export type NeedsReviewStatus = (typeof needsReviewStatuses)[number];
export type NeedsReviewReason = (typeof needsReviewReasons)[number];
export type NeedsReviewSource = (typeof needsReviewSources)[number];

// Reasons a lawyer must resolve (legal authority). Mirrors the database gate.
export const LAWYER_ONLY_REASONS: readonly NeedsReviewReason[] = ['legal_question'];

export const NEEDS_REVIEW_STATUS_LABELS: Record<NeedsReviewStatus, string> = {
  open: 'Waiting in the office queue',
  assigned: 'Given to a reviewer',
  in_review: 'Being checked',
  resolved: 'Sorted out',
  cancelled: 'Cancelled',
};

export const NEEDS_REVIEW_REASON_LABELS: Record<NeedsReviewReason, string> = {
  possible_duplicate: 'This might already be in the system',
  unclear_matter_number: 'I am not sure of the matter number',
  paper_digital_mismatch: 'The paper folder and the computer do not match',
  legal_question: 'There is a legal question',
  unknown_callback_owner: 'I do not know who should handle this',
  uncertain_urgency: 'I am not sure how urgent this is',
  uncertain_document_classification: 'I am not sure what kind of document this is',
  other: 'Something else I want checked',
};

export const NEEDS_REVIEW_SOURCE_LABELS: Record<NeedsReviewSource, string> = {
  new_client: 'New client intake',
  messenger: 'Messenger inquiry',
  call: 'Phone call',
  schedule: 'Scheduling',
  scan: 'Scan and file',
  folder: 'Paper folder',
  matter: 'Matter',
  other: 'Other',
};

export function isTerminalNeedsReviewStatus(status: NeedsReviewStatus): boolean {
  return status === 'resolved' || status === 'cancelled';
}

const ALLOWED_TRANSITIONS: Record<NeedsReviewStatus, NeedsReviewStatus[]> = {
  open: ['assigned', 'in_review', 'resolved', 'cancelled'],
  assigned: ['assigned', 'in_review', 'resolved', 'cancelled'],
  in_review: ['resolved', 'cancelled'],
  resolved: [],
  cancelled: [],
};

export function needsReviewTransitionAllowed(
  from: NeedsReviewStatus,
  to: NeedsReviewStatus,
): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

const optionalNote = z.string().trim().max(2000).optional();
const rowVersion = z.number().int().positive();

// Redacted snapshot: a shallow record of short, plain values. The secretary UI
// only ever passes non-privileged summary fields here.
const enteredSnapshot = z
  .record(z.union([z.string().max(500), z.number(), z.boolean(), z.null()]))
  .refine((value) => Object.keys(value).length <= 40, {
    message: 'Too much information was attached to this item.',
  })
  .default({});

export const CreateNeedsReviewSchema = z
  .object({
    sourceWorkflow: z.enum(needsReviewSources),
    reason: z.enum(needsReviewReasons),
    explanation: z.string().trim().max(2000).optional(),
    enteredSnapshot,
    sourceTable: z.string().trim().min(2).max(63).optional(),
    sourceRecordId: z.string().uuid().optional(),
    assignedReviewerId: z.string().uuid().optional(),
    idempotencyKey: z.string().min(8).max(200),
  })
  .superRefine((value, context) => {
    if (value.reason === 'other' && (!value.explanation || value.explanation.length < 2)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['explanation'],
        message: 'Please say briefly what you want checked.',
      });
    }
  });

export const AssignNeedsReviewSchema = z.object({
  itemId: z.string().uuid(),
  reviewerId: z.string().uuid(),
  expectedRowVersion: rowVersion,
  note: optionalNote,
});

export const StartNeedsReviewSchema = z.object({
  itemId: z.string().uuid(),
  expectedRowVersion: rowVersion,
  note: optionalNote,
});

export const ResolveNeedsReviewSchema = z.object({
  itemId: z.string().uuid(),
  resolution: z.string().trim().min(2).max(2000),
  expectedRowVersion: rowVersion,
});

export const CancelNeedsReviewSchema = z.object({
  itemId: z.string().uuid(),
  note: z.string().trim().min(2).max(2000),
  expectedRowVersion: rowVersion,
});

type RpcErrorShape = { code?: string | null; message?: string | null } | null | undefined;

// Turn a raw database/RPC error into ordinary language. Never surfaces raw SQL,
// SQLSTATEs or internal identifiers to the secretary.
export function mapNeedsReviewError(error: RpcErrorShape, fallback: string): string {
  const code = error?.code ?? '';
  const message = error?.message ?? '';

  if (code === '40001' || message.includes('changed by someone else')) {
    return 'This item was just changed by someone else. Please refresh and try again.';
  }
  if (code === '23505') {
    return 'This was already sent for checking.';
  }
  if (code === '42501') {
    return 'You are not able to do this. Please pass it to an authorized reviewer.';
  }
  // Our controlled RPCs raise plain-language, safe messages; pass those through.
  if (message && !message.startsWith('unexpected') && !/[_]{1}[a-z]+\(/.test(message)) {
    return message;
  }
  return fallback;
}
