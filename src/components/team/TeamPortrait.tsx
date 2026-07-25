import Image from 'next/image';
import type { TeamMemberProfile } from '@/lib/team/team-content';
import { isInternallyVisible, isPubliclyPublishable } from '@/lib/team/team-content';
import { cn } from '@/lib/utils';
import { FallbackAvatar } from './FallbackAvatar';

/**
 * Renders an approved portrait for the given audience, or an accessible
 * fallback avatar when no publication-cleared portrait exists.
 *
 * The audience gate is enforced here so a portrait can never leak onto a
 * surface it is not approved for: `public` requires `approved_public`,
 * `internal` requires at least `approved_internal`.
 */
export function TeamPortrait({
  profile,
  audience,
  className,
}: {
  profile: TeamMemberProfile;
  audience: 'public' | 'internal';
  className?: string;
}) {
  const cleared =
    audience === 'public'
      ? isPubliclyPublishable(profile)
      : isInternallyVisible(profile);

  const displayName =
    audience === 'public'
      ? profile.approvedFullName
      : profile.familiarName ?? profile.approvedFullName;

  if (!cleared || !profile.portrait) {
    return <FallbackAvatar name={displayName} className={className} />;
  }

  const { src, alt, responsiveSizes, focalPoint } = profile.portrait;

  return (
    <span className={cn('relative block aspect-[4/5] w-full overflow-hidden', className)}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={responsiveSizes}
        unoptimized={src.startsWith('data:')}
        style={{ objectFit: 'cover', objectPosition: `${focalPoint.x * 100}% ${focalPoint.y * 100}%` }}
      />
    </span>
  );
}
