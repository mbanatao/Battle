import { describe, expect, it } from 'vitest';
import {
  isLawyerOnlyStatus,
  isLockedStatus,
  recommendationTransitionAllowed,
  type RecommendationStatus,
} from '@/lib/validation/recommendation';

describe('recommendation lifecycle rules', () => {
  it('marks returned/accepted/superseded as lawyer-only', () => {
    expect(isLawyerOnlyStatus('returned')).toBe(true);
    expect(isLawyerOnlyStatus('accepted')).toBe(true);
    expect(isLawyerOnlyStatus('superseded')).toBe(true);
    expect(isLawyerOnlyStatus('draft')).toBe(false);
    expect(isLawyerOnlyStatus('ready_for_review')).toBe(false);
  });

  it('locks accepted and superseded from further edits', () => {
    expect(isLockedStatus('accepted')).toBe(true);
    expect(isLockedStatus('superseded')).toBe(true);
    expect(isLockedStatus('draft')).toBe(false);
    expect(isLockedStatus('returned')).toBe(false);
  });

  it('allows the author submission path', () => {
    expect(recommendationTransitionAllowed('draft', 'ready_for_review')).toBe(true);
    expect(recommendationTransitionAllowed('returned', 'ready_for_review')).toBe(true);
  });

  it('allows the lawyer review path', () => {
    expect(recommendationTransitionAllowed('ready_for_review', 'accepted')).toBe(true);
    expect(recommendationTransitionAllowed('ready_for_review', 'returned')).toBe(true);
  });

  it('only lets an accepted recommendation move to superseded', () => {
    expect(recommendationTransitionAllowed('accepted', 'superseded')).toBe(true);
    expect(recommendationTransitionAllowed('accepted', 'ready_for_review')).toBe(false);
    expect(recommendationTransitionAllowed('accepted', 'draft')).toBe(false);
    expect(recommendationTransitionAllowed('accepted', 'returned')).toBe(false);
  });

  it('treats superseded as terminal', () => {
    const targets: RecommendationStatus[] = [
      'draft',
      'ready_for_review',
      'returned',
      'accepted',
      'superseded',
    ];
    for (const to of targets) {
      expect(recommendationTransitionAllowed('superseded', to)).toBe(false);
    }
  });

  it('rejects skipping review straight to accepted from draft', () => {
    expect(recommendationTransitionAllowed('draft', 'accepted')).toBe(false);
    expect(recommendationTransitionAllowed('draft', 'returned')).toBe(false);
  });
});
