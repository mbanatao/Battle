import type { createClient } from '@/lib/supabase/server';

// Controlled office-staff choices for secretary selectors (e.g. who returns a
// call). Names come from the accepted office invitation, exactly like the
// reviewer list. These are PRESENTATION ONLY — a familiar name in a dropdown
// never grants any access or authority.

export type StaffOption = { id: string; name: string };

type MembershipRow = { user_id: string };
type InvitationRow = {
  accepted_by: string | null;
  display_name: string | null;
  email: string | null;
};

export const NOT_LISTED_OWNER = '__not_listed__';

export function buildStaffOptions(
  memberships: MembershipRow[],
  invitations: InvitationRow[],
  self?: { id: string; name: string | null },
): StaffOption[] {
  const nameByUserId = new Map<string, string>();
  for (const invite of invitations) {
    if (invite.accepted_by) {
      nameByUserId.set(invite.accepted_by, invite.display_name || invite.email || '');
    }
  }
  if (self?.id && self.name) {
    nameByUserId.set(self.id, self.name);
  }

  const seenNames = new Set<string>();
  const options: StaffOption[] = [];
  for (const membership of memberships) {
    const name = nameByUserId.get(membership.user_id) || `Office user ${membership.user_id.slice(0, 8)}`;
    // A callback owner is chosen by name (stored as a label); de-duplicate so the
    // dropdown never shows the same name twice.
    if (seenNames.has(name)) continue;
    seenNames.add(name);
    options.push({ id: membership.user_id, name });
  }
  return options.sort((a, b) => a.name.localeCompare(b.name));
}

export async function getOfficeStaff(
  supabase: Awaited<ReturnType<typeof createClient>>,
  firmId: string,
  self?: { id: string; name: string | null },
): Promise<StaffOption[]> {
  const [{ data: memberships }, { data: invitations }] = await Promise.all([
    supabase
      .from('firm_memberships')
      .select('user_id')
      .eq('firm_id', firmId)
      .eq('status', 'active'),
    supabase
      .from('firm_invitations')
      .select('accepted_by, display_name, email')
      .eq('firm_id', firmId)
      .not('accepted_by', 'is', null),
  ]);

  return buildStaffOptions(memberships ?? [], invitations ?? [], self);
}
