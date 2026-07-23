import { describe, expect, it } from 'vitest';
import {
  CreateNeedsReviewSchema,
  isTerminalNeedsReviewStatus,
  mapNeedsReviewError,
  needsReviewReasons,
  needsReviewStatuses,
  needsReviewTransitionAllowed,
  LAWYER_ONLY_REASONS,
  type NeedsReviewStatus,
} from '@/lib/validation/needs-review';

describe('needs review state machine', () => {
  it('allows the forward triage path', () => {
    expect(needsReviewTransitionAllowed('open', 'assigned')).toBe(true);
    expect(needsReviewTransitionAllowed('open', 'in_review')).toBe(true);
    expect(needsReviewTransitionAllowed('assigned', 'in_review')).toBe(true);
    expect(needsReviewTransitionAllowed('in_review', 'resolved')).toBe(true);
    expect(needsReviewTransitionAllowed('open', 'cancelled')).toBe(true);
  });

  it('treats resolved and cancelled as terminal', () => {
    for (const to of needsReviewStatuses) {
      expect(needsReviewTransitionAllowed('resolved', to)).toBe(false);
      expect(needsReviewTransitionAllowed('cancelled', to)).toBe(false);
    }
    expect(isTerminalNeedsReviewStatus('resolved')).toBe(true);
    expect(isTerminalNeedsReviewStatus('cancelled')).toBe(true);
    expect(isTerminalNeedsReviewStatus('open')).toBe(false);
  });

  it('cannot skip straight from in_review back to open', () => {
    const invalid: NeedsReviewStatus[] = ['open', 'assigned'];
    for (const to of invalid) {
      expect(needsReviewTransitionAllowed('in_review', to)).toBe(false);
    }
  });

  it('marks only legal questions as lawyer-only', () => {
    expect(LAWYER_ONLY_REASONS).toContain('legal_question');
    for (const reason of needsReviewReasons) {
      if (reason !== 'legal_question') {
        expect(LAWYER_ONLY_REASONS).not.toContain(reason);
      }
    }
  });
});

describe('create schema', () => {
  const base = {
    sourceWorkflow: 'call' as const,
    reason: 'possible_duplicate' as const,
    enteredSnapshot: { note: 'same caller?' },
    idempotencyKey: 'idem-key-123456',
  };

  it('accepts a well-formed non-other item without explanation', () => {
    expect(CreateNeedsReviewSchema.safeParse(base).success).toBe(true);
  });

  it('requires an explanation when the reason is "other"', () => {
    const result = CreateNeedsReviewSchema.safeParse({ ...base, reason: 'other' });
    expect(result.success).toBe(false);
  });

  it('accepts "other" with an explanation', () => {
    const result = CreateNeedsReviewSchema.safeParse({
      ...base,
      reason: 'other',
      explanation: 'Please check the spelling of the client name.',
    });
    expect(result.success).toBe(true);
  });

  it('rejects a too-short idempotency key', () => {
    expect(CreateNeedsReviewSchema.safeParse({ ...base, idempotencyKey: 'short' }).success).toBe(false);
  });
});

describe('ordinary-language error mapping', () => {
  it('maps optimistic-concurrency conflicts to a refresh message', () => {
    expect(mapNeedsReviewError({ code: '40001', message: 'changed by someone else' }, 'x')).toMatch(/refresh/i);
  });

  it('maps permission errors to a plain escalation message', () => {
    expect(mapNeedsReviewError({ code: '42501', message: 'insufficient_privilege' }, 'x')).toMatch(/authorized reviewer/i);
  });

  it('maps duplicate-key errors to an "already sent" message', () => {
    expect(mapNeedsReviewError({ code: '23505', message: 'duplicate key' }, 'x')).toMatch(/already sent/i);
  });

  it('passes through safe plain-language RPC messages', () => {
    const message = 'Write what was decided so the record is clear';
    expect(mapNeedsReviewError({ code: 'P0001', message }, 'fallback')).toBe(message);
  });

  it('falls back rather than leaking a raw function-call error', () => {
    expect(mapNeedsReviewError({ code: 'P0001', message: 'error in resolve_needs_review()' }, 'fallback')).toBe('fallback');
  });
});
