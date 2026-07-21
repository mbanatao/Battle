import { redirect } from 'next/navigation';
import { CheckCircle2, Clock3, ShieldCheck, UsersRound } from 'lucide-react';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { TeamInvitationActions } from '@/components/dashboard/TeamInvitationActions';
import { TeamInvitationForm } from '@/components/dashboard/TeamInvitationForm';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { formatRole } from '@/lib/dashboard/workspace';
import { createClient } from '@/lib/supabase/server';
import type { FirmInvitationRow, FirmMembership } from '@/types/domain';

const dateFormatter = new Intl.DateTimeFormat('en-PH', {
  dateStyle: 'medium',
  timeZone: 'Asia/Manila',
});

function workspaceLabel(workspace: FirmMembership['workspace_profile']) {
  const labels: Record<FirmMembership['workspace_profile'], string> = {
    role_default: 'Standard Office Workspace',
    executive_command_center: 'Executive Command Center',
    dan_desk: "Dan's Desk",
    secretary_quick_desk: 'Secretary Quick Desk',
  };

  return labels[workspace];
}

export default async function TeamSettingsPage() {
  const context = await requireFirmContext();

  if (!['firm_admin', 'managing_partner'].includes(context.membership.role)) {
    redirect('/dashboard');
  }

  const supabase = await createClient();
  const [invitationsResult, membershipsResult] = await Promise.all([
    supabase
      .from('firm_invitations')
      .select('id, firm_id, email, display_name, role, workspace_profile, status, expires_at, accepted_by, accepted_at, created_at')
      .eq('firm_id', context.firm.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('firm_memberships')
      .select('id, firm_id, user_id, role, workspace_profile, status, created_at')
      .eq('firm_id', context.firm.id)
      .order('created_at'),
  ]);

  if (invitationsResult.error) {
    throw new Error(`Unable to load firm invitations: ${invitationsResult.error.message}`);
  }

  if (membershipsResult.error) {
    throw new Error(`Unable to load firm members: ${membershipsResult.error.message}`);
  }

  const invitations = (invitationsResult.data ?? []) as FirmInvitationRow[];
  const memberships = (membershipsResult.data ?? []) as FirmMembership[];
  const invitationByUser = new Map(
    invitations
      .filter((invitation) => invitation.accepted_by)
      .map((invitation) => [invitation.accepted_by as string, invitation]),
  );
  const activeMemberships = memberships.filter((membership) => membership.status === 'active');
  const pendingInvitations = invitations.filter(
    (invitation) => invitation.status === 'pending' && new Date(invitation.expires_at).getTime() > Date.now(),
  );

  return (
    <>
      <PageHeader
        eyebrow="Administration"
        title="Attorneys and office staff"
        description="Invite each person with the exact email, role, and home panel they should receive. Access activates only after email verification."
      />

      <div className="grid gap-5 md:grid-cols-3">
        <Stat icon={UsersRound} label="Active office users" value={activeMemberships.length} />
        <Stat icon={Clock3} label="Pending invitations" value={pendingInvitations.length} />
        <Stat icon={ShieldCheck} label="Privileged invite rule" value="MFA required" />
      </div>

      <div className="mt-8 grid gap-8 xl:grid-cols-[420px_1fr] xl:items-start">
        <TeamInvitationForm firmId={context.firm.id} userId={context.userId} />

        <div className="space-y-8">
          <section className="border border-border bg-card">
            <div className="border-b border-border p-5">
              <h2 className="text-xl font-semibold">Active team</h2>
              <p className="mt-2 text-sm text-muted-foreground">The dashboard automatically changes to match each active membership.</p>
            </div>
            <div className="divide-y divide-border">
              {activeMemberships.map((membership) => {
                const invitation = invitationByUser.get(membership.user_id);
                const isCurrentUser = membership.user_id === context.userId;

                return (
                  <article key={membership.id} className="grid gap-4 p-5 md:grid-cols-[1fr_auto] md:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold">
                          {isCurrentUser
                            ? context.profile.display_name ?? context.userEmail ?? 'Current office user'
                            : invitation?.display_name ?? invitation?.email ?? `Office user ${membership.user_id.slice(0, 8)}`}
                        </p>
                        {isCurrentUser ? (
                          <span className="rounded-full bg-primary/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-primary">You</span>
                        ) : null}
                      </div>
                      <p className="mt-2 text-sm text-muted-foreground">
                        {invitation?.email ?? (isCurrentUser ? context.userEmail : 'Activated office account')}
                      </p>
                    </div>
                    <div className="md:text-right">
                      <p className="text-sm font-medium">{formatRole(membership.role)}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{workspaceLabel(membership.workspace_profile)}</p>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          <section className="border border-border bg-card">
            <div className="border-b border-border p-5">
              <h2 className="text-xl font-semibold">Invitation history</h2>
              <p className="mt-2 text-sm text-muted-foreground">Pending links can be resent or revoked. Accepted records preserve who was provisioned.</p>
            </div>
            <div className="divide-y divide-border">
              {invitations.length > 0 ? (
                invitations.map((invitation) => (
                  <article key={invitation.id} className="grid gap-4 p-5 lg:grid-cols-[1fr_auto] lg:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold">{invitation.display_name ?? invitation.email}</p>
                        <span className="rounded-full border border-border px-2 py-1 text-[10px] font-semibold uppercase tracking-wide">
                          {invitation.status}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-muted-foreground">{invitation.email}</p>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {formatRole(invitation.role)} · {workspaceLabel(invitation.workspace_profile)} · created {dateFormatter.format(new Date(invitation.created_at))}
                      </p>
                    </div>
                    {invitation.status === 'pending' ? (
                      <TeamInvitationActions invitationId={invitation.id} email={invitation.email} />
                    ) : (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        {invitation.accepted_at ? `Accepted ${dateFormatter.format(new Date(invitation.accepted_at))}` : 'Closed'}
                      </div>
                    )}
                  </article>
                ))
              ) : (
                <p className="p-5 text-sm text-muted-foreground">No invitation records yet.</p>
              )}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof UsersRound;
  label: string;
  value: string | number;
}) {
  return (
    <article className="border border-border bg-card p-5">
      <Icon className="h-5 w-5 text-secondary" aria-hidden="true" />
      <p className="mt-4 text-2xl font-semibold">{value}</p>
      <p className="mt-1 text-sm text-muted-foreground">{label}</p>
    </article>
  );
}
