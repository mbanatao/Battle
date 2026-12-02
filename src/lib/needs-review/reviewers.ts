import type { createClient } from '@/lib/supabase/server';
import type { MembershipRole } from '@/types/domain';

export type ReviewerOption = { id: string; name: string };

// Roles allowed to review the office queue. Mirrors can_review_needs_review in
// migration 202607230001. The legal secretary escalates but does not self-review.
export const REVIEW_ROLES: readonly MembershipRole[] = [
  'firm_admin',
  'managing_partner',
  'partner',
  'associate',
  'paralegal',
];

export const LAWYER_ROLES: readonly MembershipRole[] = [
  'firm_admin',
  'managing_partner',
  'partner',
];

export function canReviewRole(role: MembershipRole): boolean {
  return REVIEW_ROLES.includes(role);
}

export function canResolveLegalRole(role: MembershipRole): boolean {
  return LAWYER_ROLES.includes(role);
}

// Resolve the firm's authorized reviewers with friendly display names, using the
// accepted office invitation as the name source (the self-only profiles policy
// does not expose colleagues' names).
export async function getFirmReviewers(
  supabase: Awaited<ReturnType<typeof createClient>>,
  firmId: string,
): Promise<ReviewerOption[]> {
  const [{ data: memberships }, { data: invitations }] = await Promise.all([
    supabase
      .from('firm_memberships')
      .select('user_id, role')
      .eq('firm_id', firmId)
      .eq('status', 'active'),
    supabase
      .from('firm_invitations')
      .select('accepted_by, display_name, email')
      .eq('firm_id', firmId)
      .not('accepted_by', 'is', null),
  ]);

  const nameByUserId = new Map<string, string>();
  for (const invite of invitations ?? []) {
    if (invite.accepted_by) {
      nameByUserId.set(invite.accepted_by, invite.display_name || invite.email || '');
    }
  }

  return (memberships ?? [])
    .filter((membership) => REVIEW_ROLES.includes(membership.role as MembershipRole))
    .map((membership) => ({
      id: membership.user_id as string,
      name: nameByUserId.get(membership.user_id as string) || `Office user ${(membership.user_id as string).slice(0, 8)}`,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
