import { describe, expect, it } from 'vitest';
import { DAN_TEJADA_PORTRAIT_SRC } from '@/lib/team/dan-tejada-portrait';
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
  it('publishes only the owner-approved public profile by default', () => {
    expect(TEAM_DIRECTORY).toHaveLength(1);
    expect(publicTeam()).toHaveLength(1);
    expect(internalTeam()).toHaveLength(1);
    expect(publicTeam()[0]).toMatchObject({
      id: 'dan-tejada',
      approvedFullName: 'Dan Devey “Nong Dan” Tejada',
      approvedPublicTitle: 'Director of External Affairs & Community Partnerships',
      approvalState: 'approved_public',
      permissionEvidenceRef: 'DEC-032',
    });
  });

  it('never publishes a draft or pending profile publicly', () => {
    const draft = makeProfile({
      approvedFullName: 'Synthetic Person',
      approvedPublicTitle: 'Synthetic Title',
      approvalState: 'draft',
      publicVisibility: true,
      permissionEvidenceRef: 'SYNTHETIC-APPROVAL',
    });
    const pending = makeProfile({ ...draft, approvalState: 'pending_approval' });
    const internalOnly = makeProfile({
      approvedFullName: 'Synthetic Person',
      approvedPublicTitle: 'Synthetic Title',
      approvalState: 'approved_internal',
      publicVisibility: true,
      internalVisibility: true,
      permissionEvidenceRef: 'SYNTHETIC-APPROVAL',
    });

    expect(isPubliclyPublishable(draft)).toBe(false);
    expect(isPubliclyPublishable(pending)).toBe(false);
    expect(isPubliclyPublishable(internalOnly)).toBe(false);
    expect(isInternallyVisible(internalOnly)).toBe(true);
  });

  it('requires approved_public plus name, title and approval evidence to publish', () => {
    const missingTitle = makeProfile({
      approvedFullName: 'Synthetic Person',
      approvalState: 'approved_public',
      publicVisibility: true,
      permissionEvidenceRef: 'SYNTHETIC-APPROVAL',
    });
    const missingEvidence = makeProfile({
      approvedFullName: 'Synthetic Person',
      approvedPublicTitle: 'Synthetic Title',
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
    expect(isPubliclyPublishable(missingEvidence)).toBe(false);
    expect(isPubliclyPublishable(complete)).toBe(true);
    expect(publicTeam([missingTitle, missingEvidence, complete])).toEqual([complete]);
  });

  it('withdrawn profiles are never shown', () => {
    const withdrawn = makeProfile({
      approvedFullName: 'Synthetic Person',
      approvedPublicTitle: 'Synthetic Title',
      approvalState: 'withdrawn',
      publicVisibility: true,
      internalVisibility: true,
      permissionEvidenceRef: 'SYNTHETIC-APPROVAL',
    });
    expect(isPubliclyPublishable(withdrawn)).toBe(false);
    expect(isInternallyVisible(withdrawn)).toBe(false);
  });

  it('assembles the approved portrait into a valid WebP data asset', () => {
    const encoded = DAN_TEJADA_PORTRAIT_SRC.replace('data:image/webp;base64,', '');
    const bytes = Buffer.from(encoded, 'base64');

    expect(bytes).toHaveLength(15_268);
    expect(bytes.subarray(0, 4).toString('ascii')).toBe('RIFF');
    expect(bytes.subarray(8, 12).toString('ascii')).toBe('WEBP');
  });

  it('derives safe initials for the fallback avatar', () => {
    expect(initialsFor('Maria Clara Santos')).toBe('MC');
    expect(initialsFor('Batalla')).toBe('B');
    expect(initialsFor(null)).toBe('—');
    expect(initialsFor('   ')).toBe('—');
  });
});
