/**
 * Team content and portrait approval system.
 *
 * Personalization rule (docs/28, docs/31, MASTER_INDEX global non-negotiables):
 * a portrait or familiar name never replaces authentication, authorization or
 * verified public-title approval. Public names, titles, biographies and image
 * publication each require their own approval record.
 *
 * This module is the approval pipeline. Public pages may render ONLY profiles
 * whose state is `approved_public`. Nothing here invents a person's identity,
 * title, biography, credentials or specialties.
 */

export type ApprovalState =
  | 'draft'
  | 'pending_approval'
  | 'approved_internal'
  | 'approved_public'
  | 'withdrawn';

export interface PortraitAsset {
  /** App-relative asset path (e.g. /team/portraits/...). */
  src: string;
  /** Responsive `sizes` hint for the underlying image. */
  responsiveSizes: string;
  /** Focal point (0..1) so cropping keeps the face centered. */
  focalPoint: { x: number; y: number };
  /** Required descriptive alt text. */
  alt: string;
}

export interface TeamMemberProfile {
  /** Immutable identifier used by internal staff selectors and attribution. */
  id: string;
  approvedFullName: string | null;
  /** Familiar office name, once approved for the relevant audience. */
  familiarName: string | null;
  approvedPublicTitle: string | null;
  approvedInternalTitle: string | null;
  /** Factual, approved biography. Never invented. */
  biography: string | null;
  responsibilityAreas: string[];
  portrait: PortraitAsset | null;
  publicVisibility: boolean;
  internalVisibility: boolean;
  approvalState: ApprovalState;
  /** ISO date the current approval state was granted. */
  approvalDate: string | null;
  /** Reference to the written permission/approval evidence. */
  permissionEvidenceRef: string | null;
}

/**
 * The team directory.
 *
 * INTENTIONALLY CONTAINS NO `approved_public` PROFILE.
 *
 * As of 2026-07-23 no staff name, public title, biography or portrait has an
 * owner-confirmed publication approval on record. A principal portrait was
 * previously published and then reverted (see git history and
 * docs/19_DECISION_REGISTER.md). Until a written publication approval and the
 * corresponding portrait asset exist, this list stays empty of public entries
 * so the pipeline cannot publish an unapproved identity.
 *
 * To publish a team member, add an entry with:
 *   approvalState: 'approved_public', publicVisibility: true,
 *   approvedFullName, approvedPublicTitle, a real portrait asset and a
 *   permissionEvidenceRef pointing at the written approval.
 */
export const TEAM_DIRECTORY: readonly TeamMemberProfile[] = [];

/** True only when the profile is cleared for public publication. */
export function isPubliclyPublishable(profile: TeamMemberProfile): boolean {
  return (
    profile.approvalState === 'approved_public' &&
    profile.publicVisibility &&
    Boolean(profile.approvedFullName) &&
    Boolean(profile.approvedPublicTitle)
  );
}

/** True when the profile may be shown inside the office (internal surfaces). */
export function isInternallyVisible(profile: TeamMemberProfile): boolean {
  return (
    (profile.approvalState === 'approved_internal' ||
      profile.approvalState === 'approved_public') &&
    profile.internalVisibility
  );
}

/** Profiles cleared for the public Meet the Team page and homepage. */
export function publicTeam(
  directory: readonly TeamMemberProfile[] = TEAM_DIRECTORY,
): TeamMemberProfile[] {
  return directory.filter(isPubliclyPublishable);
}

/** Profiles that may appear in internal staff selectors and attribution. */
export function internalTeam(
  directory: readonly TeamMemberProfile[] = TEAM_DIRECTORY,
): TeamMemberProfile[] {
  return directory.filter(isInternallyVisible);
}

/** Initials for the accessible fallback avatar. */
export function initialsFor(name: string | null | undefined): string {
  if (!name) return '—';
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);
  if (parts.length === 0) return '—';
  return parts.map((part) => part.charAt(0).toUpperCase()).join('');
}
