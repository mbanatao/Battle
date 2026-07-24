import { describe, expect, it } from 'vitest';
import {
  TEAM_DIRECTORY,
  initialsFor,
  internalTeam,
  isInternallyVisible,
  isPubliclyPublishable,
  publicTeam,
  type TeamMemberProfile,
} from '@/lib/team/team-content';

function makeProfile(overrides: Partial<TeamMemberProfile>): TeamMemberProfile {
  return {
    id: 'synthetic-1',
    approvedFullName: null,
    familiarName: null,
    approvedPublicTitle: null,
    approvedInternalTitle: null,
    biography: null,
    responsibilityAreas: [],
    portrait: null,
    publicVisibility: false,
    internalVisibility: false,
    approvalState: 'draft',
    approvalDate: null,
    permissionEvidenceRef: null,
    ...overrides,
  };
}

describe('team content approval pipeline', () => {
  it('publishes NO team member by default (nothing is approved for publication)', () => {
    expect(TEAM_DIRECTORY).toHaveLength(0);
    expect(publicTeam()).toHaveLength(0);
    expect(internalTeam()).toHaveLength(0);
  });

  it('never publishes a draft or pending profile publicly', () => {
    const draft = makeProfile({
      approvedFullName: 'Synthetic Person',
      approvedPublicTitle: 'Synthetic Title',
      approvalState: 'draft',
      publicVisibility: true,
    });
    const pending = makeProfile({ ...draft, approvalState: 'pending_approval' });
    const internalOnly = makeProfile({
      approvedFullName: 'Synthetic Person',
      approvedPublicTitle: 'Synthetic Title',
      approvalState: 'approved_internal',
      publicVisibility: true,
      internalVisibility: true,
    });

    expect(isPubliclyPublishable(draft)).toBe(false);
    expect(isPubliclyPublishable(pending)).toBe(false);
    expect(isPubliclyPublishable(internalOnly)).toBe(false);
    // approved_internal is visible internally, but never public.
    expect(isInternallyVisible(internalOnly)).toBe(true);
  });

  it('requires approved_public plus name and title to publish', () => {
    const missingTitle = makeProfile({
      approvedFullName: 'Synthetic Person',
      approvalState: 'approved_public',
      publicVisibility: true,
    });
    const complete = makeProfile({
      approvedFullName: 'Synthetic Person',
      approvedPublicTitle: 'Synthetic Title',
      approvalState: 'approved_public',
      publicVisibility: true,
      permissionEvidenceRef: 'DECISION-XYZ',
    });

    expect(isPubliclyPublishable(missingTitle)).toBe(false);
    expect(isPubliclyPublishable(complete)).toBe(true);
    expect(publicTeam([missingTitle, complete])).toEqual([complete]);
  });

  it('withdrawn profiles are never shown', () => {
    const withdrawn = makeProfile({
      approvedFullName: 'Synthetic Person',
      approvedPublicTitle: 'Synthetic Title',
      approvalState: 'withdrawn',
      publicVisibility: true,
      internalVisibility: true,
    });
    expect(isPubliclyPublishable(withdrawn)).toBe(false);
    expect(isInternallyVisible(withdrawn)).toBe(false);
  });

  it('derives safe initials for the fallback avatar', () => {
    expect(initialsFor('Maria Clara Santos')).toBe('MC');
    expect(initialsFor('Batalla')).toBe('B');
    expect(initialsFor(null)).toBe('—');
    expect(initialsFor('   ')).toBe('—');
  });
});
