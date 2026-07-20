import { notFound } from 'next/navigation';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { MatterNotesForm } from './MatterNotesForm';
import { MatterChronologyForm } from './MatterChronologyForm';
import Link from 'next/link';

export default async function MatterWorkspacePage({ params }: { params: { id: string } }) {
  const context = await requireFirmContext();
  const supabase = await createClient();

  // Fetch matter details
  const { data: matter } = await supabase
    .from('matters')
    .select(`
      *,
      responsible_lawyer:profiles!matters_responsible_lawyer_id_fkey(display_name),
      client:contacts!matters_client_contact_id_fkey(display_name)
    `)
    .eq('firm_id', context.firm.id)
    .eq('id', params.id)
    .single();

  if (!matter) notFound();

  // Fetch Team
  const { data: team } = await supabase
    .from('matter_memberships')
    .select('*, user:profiles!matter_memberships_user_id_fkey(display_name)')
    .eq('firm_id', context.firm.id)
    .eq('matter_id', matter.id);

  // Fetch Notes
  const { data: notes } = await supabase
    .from('matter_notes')
    .select('*, author:profiles!matter_notes_author_id_fkey(display_name)')
    .eq('firm_id', context.firm.id)
    .eq('matter_id', matter.id)
    .order('created_at', { ascending: false });

  // Fetch Chronology
  const { data: chronology } = await supabase
    .from('matter_chronology_events')
    .select('*, author:profiles!matter_chronology_events_author_id_fkey(display_name)')
    .eq('firm_id', context.firm.id)
    .eq('matter_id', matter.id)
    .order('occurred_at', { ascending: true });

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Matter Workspace"
        title={`${matter.matter_number} - ${matter.title}`}
        description={`Status: ${matter.status.toUpperCase()} | Client: ${matter.client?.display_name || 'N/A'}`}
      />

      {/* Grid Layout for Hub */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Column: Team & Details */}
        <div className="space-y-6">
          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-semibold border-b pb-2">Overview</h3>
            <div className="space-y-3 text-sm">
              <div><span className="font-semibold text-muted-foreground">Responsible Lawyer:</span> {matter.responsible_lawyer?.display_name}</div>
              <div><span className="font-semibold text-muted-foreground">Opened:</span> {matter.opened_at}</div>
              <div><span className="font-semibold text-muted-foreground">Confidentiality:</span> {matter.confidentiality_level}</div>
            </div>
            
            <div className="mt-6 border-t pt-4">
              <h4 className="font-medium mb-3">Case Team Access</h4>
              <ul className="space-y-2 text-sm">
                {team?.map((member: any) => (
                  <li key={member.id} className="flex justify-between">
                    <span>{member.user?.display_name}</span>
                    <span className="text-muted-foreground uppercase text-xs">{member.access_level}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          
          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-semibold border-b pb-2">Quick Actions</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href={`/dashboard/matters/${matter.id}/tasks`} className="text-primary hover:underline">
                  Manage Tasks
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Middle Column: Chronology */}
        <div className="space-y-6 lg:col-span-1 border-l border-r px-4 border-border">
          <h3 className="text-lg font-semibold pb-2 border-b">Fact Chronology</h3>
          <MatterChronologyForm matterId={matter.id} />
          
          <div className="mt-6 space-y-4">
            {chronology?.length === 0 ? (
              <p className="text-sm text-muted-foreground">No events recorded.</p>
            ) : (
              chronology?.map((event: any) => (
                <div key={event.id} className="border-l-2 border-primary pl-4 py-1">
                  <div className="text-xs font-semibold text-muted-foreground">{new Date(event.occurred_at).toLocaleDateString()}</div>
                  <div className="font-medium text-sm mt-1">{event.title}</div>
                  <div className="text-sm text-muted-foreground mt-1 whitespace-pre-wrap">{event.facts}</div>
                  <div className="text-xs text-muted-foreground mt-2 text-right">- {event.author?.display_name}</div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Notes */}
        <div className="space-y-6 lg:col-span-1">
          <h3 className="text-lg font-semibold pb-2 border-b">Internal Notes</h3>
          <MatterNotesForm matterId={matter.id} />
          
          <div className="mt-6 space-y-4">
            {notes?.length === 0 ? (
              <p className="text-sm text-muted-foreground">No notes recorded.</p>
            ) : (
              notes?.map((note: any) => (
                <div key={note.id} className="bg-muted/30 p-3 rounded text-sm">
                  <div className="whitespace-pre-wrap">{note.content}</div>
                  <div className="flex justify-between items-center mt-3 text-xs text-muted-foreground">
                    <span className="uppercase font-semibold">{note.visibility}</span>
                    <span>{note.author?.display_name} - {new Date(note.created_at).toLocaleString()}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
