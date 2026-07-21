import { describe, expect, it } from 'vitest';
import {
  INTAKE_STATUSES,
  intakeTransitionAllowed,
  type IntakeStatus,
} from '@/lib/validation/intake';

describe('intake state machine', () => {
  it('allows the forward workflow path', () => {
    expect(intakeTransitionAllowed('pending', 'conflict_review')).toBe(true);
    expect(intakeTransitionAllowed('conflict_review', 'cleared')).toBe(true);
    expect(intakeTransitionAllowed('conflict_review', 'rejected')).toBe(true);
    expect(intakeTransitionAllowed('cleared', 'consultation_scheduled')).toBe(true);
    expect(intakeTransitionAllowed('consultation_scheduled', 'converted')).toBe(true);
  });

  it('allows a recorded decision to conclude review directly from pending', () => {
    expect(intakeTransitionAllowed('pending', 'cleared')).toBe(true);
    expect(intakeTransitionAllowed('pending', 'rejected')).toBe(true);
  });

  it('allows no-op same-status updates (field edits)', () => {
    for (const status of INTAKE_STATUSES) {
      expect(intakeTransitionAllowed(status, status)).toBe(true);
    }
  });

  it('blocks skipping the ordered scheduling/conversion steps', () => {
    expect(intakeTransitionAllowed('pending', 'consultation_scheduled')).toBe(false);
    expect(intakeTransitionAllowed('pending', 'converted')).toBe(false);
    expect(intakeTransitionAllowed('conflict_review', 'consultation_scheduled')).toBe(false);
    expect(intakeTransitionAllowed('cleared', 'converted')).toBe(false);
  });

  it('treats rejected and converted as terminal', () => {
    const targets: IntakeStatus[] = INTAKE_STATUSES.filter((s) => s !== 'rejected');
    for (const to of targets) {
      expect(intakeTransitionAllowed('rejected', to)).toBe(false);
    }
    const convertedTargets: IntakeStatus[] = INTAKE_STATUSES.filter((s) => s !== 'converted');
    for (const to of convertedTargets) {
      expect(intakeTransitionAllowed('converted', to)).toBe(false);
    }
  });

  it('blocks moving backwards through the workflow', () => {
    expect(intakeTransitionAllowed('cleared', 'conflict_review')).toBe(false);
    expect(intakeTransitionAllowed('cleared', 'pending')).toBe(false);
    expect(intakeTransitionAllowed('consultation_scheduled', 'cleared')).toBe(false);
  });
});
