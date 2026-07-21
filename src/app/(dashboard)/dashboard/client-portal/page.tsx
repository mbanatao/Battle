import { MessageSquareLock, ShieldCheck, ShieldOff, UserCheck } from 'lucide-react';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { PortalGrantActions } from '@/components/dashboard/PortalGrantActions';
import { PortalGrantForm } from '@/components/dashboard/PortalGrantForm';
import { PortalMessageForm } from '@/components/portal/PortalMessageForm';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import type { MatterRow, PortalAccessGrantRow, PortalMessageRow } from '@/types/domain';

const dateFormatter = new Intl.DateTimeFormat('en-PH', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Manila',
});

export default async function ClientPortalManagementPage() {
  const context = await requireFirmContext();
  const supabase = await createClient();

  const [mattersResult, grantsResult] = await Promise.all([
    supabase
      .from('matters')
      .select('id, firm_id, matter_number, title, status, practice_area, responsible_lawyer_id, opened_at, created_at')
      .eq('firm_id', context.firm.id)
      .order('matter_number'),
    supabase
      .from('portal_access_grants')
      .select('id, firm_id, matter_id, email, display_name, user_id, status, claimed_at, revoked_at, created_at')
      .eq('firm_id', context.firm.id)
      .order('created_at', { ascending: false }),
  ]);

  if (mattersResult.error) {
    throw new Error(`Unable to load matters for portal management: ${mattersResult.error.message}`);
  }

  if (grantsResult.error) {
    throw new Error(`Unable to load client portal grants: ${grantsResult.error.message}`);
  }

  const matters = (mattersResult.data ?? []) as MatterRow[];
  const grants = (grantsResult.data ?? []) as PortalAccessGrantRow[];
  const grantIds = grants.map((grant) => grant.id);
  const messagesResult = grantIds.length > 0
    ? await supabase
        .from('portal_messages')
        .select('id, grant_id, sender_user_id, sender_kind, body, created_at')
        .in('grant_id', grantIds)
        .order('created_at')
    : { data: [], error: null };

  if (messagesResult.error) {
    throw new Error(`Unable to load client portal messages: ${messagesResult.error.message}`);
  }

  const messages = (messagesResult.data ?? []) as PortalMessageRow[];
  const matterById = new Map(matters.map((matter) => [matter.id, matter]));
  const activeCount = grants.filter((grant) => grant.status === 'active').length;
  const pendingCount = grants.filter((grant) => grant.status === 'pending').length;
  const unreadClientMessages = messages.filter((message) => message.sender_kind === 'client').length;
  const canCreateGrants = ['firm_admin', 'managing_partner', 'partner', 'associate'].includes(context.membership.role);

  return (
    <>
      <PageHeader
        eyebrow="Client collaboration"
        title="Client portal control"
        description="Approve one matter at a time, see whether the client has claimed access, and keep portal messages inside the matter record."
      />

      <div className="grid gap-5 md:grid-cols-3">
        <Stat icon={UserCheck} label="Active client grants" value={activeCount} />
        <Stat icon={ShieldCheck} label="Awaiting client sign-in" value={pendingCount} />
        <Stat icon={MessageSquareLock} label="Client messages retained" value={unreadClientMessages} />
      </div>

      <div className="mt-8 grid gap-8 xl:grid-cols-[420px_1fr] xl:items-start">
        {canCreateGrants ? (
          <PortalGrantForm
            firmId={context.firm.id}
            userId={context.userId}
            matters={matters.map((matter) => ({
              id: matter.id,
              matter_number: matter.matter_number,
              title: matter.title,
            }))}
          />
        ) : (
          <aside className="border border-border bg-card p-6">
            <ShieldOff className="h-6 w-6 text-secondary" aria-hidden="true" />
            <h2 className="mt-4 text-xl font-semibold">Grant approval is restricted</h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              You may read portal threads for matters already available to your role. A matter manager must approve or revoke client access.
            </p>
          </aside>
        )}

        <section className="space-y-6">
          {grants.length > 0 ? (
            grants.map((grant) => {
              const matter = matterById.get(grant.matter_id);
              const thread = messages.filter((message) => message.grant_id === grant.id);

              return (
                <article key={grant.id} className="overflow-hidden border border-border bg-card">
                  <div className="grid gap-4 border-b border-border bg-muted/40 p-5 lg:grid-cols-[1fr_auto] lg:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-semibold">{grant.display_name ?? grant.email}</h2>
                        <span className="rounded-full border border-border bg-background px-2 py-1 text-[10px] font-semibold uppercase tracking-wide">
                          {grant.status}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-muted-foreground">{grant.email}</p>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {matter ? `${matter.matter_number} — ${matter.title}` : 'Matter no longer visible'}
                        {grant.claimed_at ? ` · claimed ${dateFormatter.format(new Date(grant.claimed_at))}` : ' · secure link not yet claimed'}
                      </p>
                    </div>
                    {grant.status !== 'revoked' ? <PortalGrantActions grantId={grant.id} email={grant.email} /> : null}
                  </div>

                  <div className="grid gap-6 p-5 lg:grid-cols-[1fr_360px]">
                    <div>
                      <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Portal thread</h3>
                      <div className="mt-4 space-y-3">
                        {thread.length > 0 ? (
                          thread.map((message) => (
                            <div
                              key={message.id}
                              className={
                                message.sender_kind === 'office'
                                  ? 'ml-auto max-w-2xl border border-primary/20 bg-primary/10 p-4'
                                  : 'mr-auto max-w-2xl border border-border bg-background p-4'
                              }
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                  {message.sender_kind === 'office' ? 'Office' : grant.display_name ?? 'Client'}
                                </p>
                                <time className="text-xs text-muted-foreground" dateTime={message.created_at}>
                                  {dateFormatter.format(new Date(message.created_at))}
                                </time>
                              </div>
                              <p className="mt-3 whitespace-pre-wrap text-sm leading-6">{message.body}</p>
                            </div>
                          ))
                        ) : (
                          <p className="border border-dashed border-border p-4 text-sm text-muted-foreground">No portal messages yet.</p>
                        )}
                      </div>
                    </div>
                    <div className="border-t border-border pt-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                      {grant.status === 'active' ? (
                        <PortalMessageForm grantId={grant.id} userId={context.userId} senderKind="office" />
                      ) : (
                        <p className="text-sm leading-6 text-muted-foreground">
                          Replies open only after the client claims the approved email grant. Revoked threads remain readable but cannot receive new portal messages.
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          ) : (
            <div className="border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
              No matter has been shared to the client portal yet.
            </div>
          )}
        </section>
      </div>
    </>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof UserCheck;
  label: string;
  value: number;
}) {
  return (
    <article className="border border-border bg-card p-5">
      <Icon className="h-5 w-5 text-secondary" aria-hidden="true" />
      <p className="mt-4 text-2xl font-semibold">{value}</p>
      <p className="mt-1 text-sm text-muted-foreground">{label}</p>
    </article>
  );
}
