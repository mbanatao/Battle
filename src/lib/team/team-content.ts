import { DAN_TEJADA_PORTRAIT_SRC } from './dan-tejada-portrait';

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
  /** App-relative asset path or an optimized data asset. */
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
 * The approved team directory.
 *
 * DEC-032 records the owner's approval of Dan Devey “Nong Dan” Tejada's public
 * display name, title, biography and supplied portrait. The public title is a
 * relationship and community-partnership role; it does not present him as an
 * attorney and does not alter any BatallaOS authorization.
 */
export const TEAM_DIRECTORY: readonly TeamMemberProfile[] = [
  {
    id: 'dan-tejada',
    approvedFullName: 'Dan Devey “Nong Dan” Tejada',
    familiarName: 'Nong Dan',
    approvedPublicTitle: 'Director of External Affairs & Community Partnerships',
    approvedInternalTitle: 'Trusted Senior Associate',
    biography:
      'A trusted community connector with deep roots in Aklan, Nong Dan leads relationship-building, external coordination, and strategic partnerships for Batalla & Associates.',
    responsibilityAreas: [
      'External Affairs',
      'Community Partnerships',
      'Strategic Relationships',
    ],
    portrait: {
      src: DAN_TEJADA_PORTRAIT_SRC,
      responsiveSizes: '(min-width: 1024px) 38vw, (min-width: 640px) 50vw, 100vw',
      focalPoint: { x: 0.5, y: 0.42 },
      alt: 'Portrait of Dan Devey “Nong Dan” Tejada wearing a dark suit and tie in a professional office setting.',
    },
    publicVisibility: true,
    internalVisibility: true,
    approvalState: 'approved_public',
    approvalDate: '2026-07-25',
    permissionEvidenceRef: 'DEC-032',
  },
];

/** True only when the profile is cleared for public publication. */
export function isPubliclyPublishable(profile: TeamMemberProfile): boolean {
  return (
    profile.approvalState === 'approved_public' &&
    profile.publicVisibility &&
    Boolean(profile.approvedFullName) &&
    Boolean(profile.approvedPublicTitle) &&
    Boolean(profile.permissionEvidenceRef)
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
