import type { TeamMemberProfile } from '@/lib/team/team-content';
import { cn } from '@/lib/utils';
import { TeamPortrait } from './TeamPortrait';

/**
 * Presents an approved staff member's name, title and (optional) portrait for a
 * specific audience. Public audiences see only `approved_public` fields; the
 * component never renders an unapproved name or title.
 */
export function StaffIdentity({
  profile,
  audience,
  withPortrait = true,
  className,
}: {
  profile: TeamMemberProfile;
  audience: 'public' | 'internal';
  withPortrait?: boolean;
  className?: string;
}) {
  const name =
    audience === 'public'
      ? profile.approvedFullName
      : profile.familiarName ?? profile.approvedFullName;
  const title =
    audience === 'public' ? profile.approvedPublicTitle : profile.approvedInternalTitle;

  return (
    <div className={cn('flex items-center gap-3', className)}>
      {withPortrait ? (
        <TeamPortrait profile={profile} audience={audience} className="h-12 w-12 !aspect-square" />
      ) : null}
      <span className="leading-tight">
        <span className="block font-semibold">{name ?? 'Office staff'}</span>
        {title ? <span className="block text-sm text-muted-foreground">{title}</span> : null}
      </span>
    </div>
  );
}
