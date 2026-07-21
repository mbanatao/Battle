import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import { MatterChronologyForm } from './MatterChronologyForm';
import { MatterNotesForm } from './MatterNotesForm';

type Profile = { display_name: string | null };
type Contact = { display_name: string | null };

type MatterTeamMember = {
  id: string;
  access_level: string;
  user: Profile | null;
};

type ChronologyEvent = {
  id: string;
  occurred_at: string;
  title: string;
  facts: string;
  author: Profile | null;
};

type MatterNote = {
  id: string;
  content: string;
  visibility: string;
  created_at: string;
  author: Profile | null;
};

type RawTeamMember = Omit<MatterTeamMember, 'user'> & {
  user: Profile | Profile[] | null;
};

type RawChronologyEvent = Omit<ChronologyEvent, 'author'> & {
  author: Profile | Profile[] | null;
};

type RawMatterNote = Omit<MatterNote, 'author'> & {
  author: Profile | Profile[] | null;
};

function firstRelated<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

export default async function MatterWorkspacePage({ params }: { params: { id: string } }) {
  const context = await requireFirmContext();
  const supabase = await createClient();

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

  const { data: teamData } = await supabase
    .from('matter_memberships')
    .select('*, user:profiles!matter_memberships_user_id_fkey(display_name)')
    .eq('firm_id', context.firm.id)
    .eq('matter_id', matter.id);

  const { data: notesData } = await supabase
    .from('matter_notes')
    .select('*, author:profiles!matter_notes_author_id_fkey(display_name)')
    .eq('firm_id', context.firm.id)
    .eq('matter_id', matter.id)
    .order('created_at', { ascending: false });

  const { data: chronologyData } = await supabase
    .from('matter_chronology_events')
    .select('*, author:profiles!matter_chronology_events_author_id_fkey(display_name)')
    .eq('firm_id', context.firm.id)
    .eq('matter_id', matter.id)
    .order('occurred_at', { ascending: true });

  const responsibleLawyer = firstRelated(
    matter.responsible_lawyer as Profile | Profile[] | null,
  );
  const client = firstRelated(matter.client as Contact | Contact[] | null);
  const team: MatterTeamMember[] = ((teamData ?? []) as unknown as RawTeamMember[]).map((member) => ({
    id: member.id,
    access_level: member.access_level,
    user: firstRelated(member.user),
  }));
  const notes: MatterNote[] = ((notesData ?? []) as unknown as RawMatterNote[]).map((note) => ({
    id: note.id,
    content: note.content,
    visibility: note.visibility,
    created_at: note.created_at,
    author: firstRelated(note.author),
  }));
  const chronology: ChronologyEvent[] = ((chronologyData ?? []) as unknown as RawChronologyEvent[]).map((event) => ({
    id: event.id,
    occurred_at: event.occurred_at,
    title: event.title,
    facts: event.facts,
    author: firstRelated(event.author),
  }));

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Matter Workspace"
        title={`${matter.matter_number} - ${matter.title}`}
        description={`Status: ${matter.status.toUpperCase()} | Client: ${client?.display_name || 'N/A'}`}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6">
          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="mb-4 border-b pb-2 text-lg font-semibold">Overview</h3>
            <div className="space-y-3 text-sm">
              <div><span className="font-semibold text-muted-foreground">Responsible Lawyer:</span> {responsibleLawyer?.display_name || 'N/A'}</div>
              <div><span className="font-semibold text-muted-foreground">Opened:</span> {matter.opened_at}</div>
              <div><span className="font-semibold text-muted-foreground">Confidentiality:</span> {matter.confidentiality_level}</div>
            </div>

            <div className="mt-6 border-t pt-4">
              <h4 className="mb-3 font-medium">Case Team Access</h4>
              <ul className="space-y-2 text-sm">
                {team.map((member) => (
                  <li key={member.id} className="flex justify-between">
                    <span>{member.user?.display_name || 'Unnamed team member'}</span>
                    <span className="text-xs uppercase text-muted-foreground">{member.access_level}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="mb-4 border-b pb-2 text-lg font-semibold">Quick Actions</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href={`/dashboard/matters/${matter.id}/tasks`} className="text-primary hover:underline">
                  Manage Tasks
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="space-y-6 border-l border-r border-border px-4 lg:col-span-1">
          <h3 className="border-b pb-2 text-lg font-semibold">Fact Chronology</h3>
          <MatterChronologyForm matterId={matter.id} />

          <div className="mt-6 space-y-4">
            {chronology.length === 0 ? (
              <p className="text-sm text-muted-foreground">No events recorded.</p>
            ) : chronology.map((event) => (
              <div key={event.id} className="border-l-2 border-primary py-1 pl-4">
                <div className="text-xs font-semibold text-muted-foreground">{new Date(event.occurred_at).toLocaleDateString()}</div>
                <div className="mt-1 text-sm font-medium">{event.title}</div>
                <div className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{event.facts}</div>
                <div className="mt-2 text-right text-xs text-muted-foreground">- {event.author?.display_name || 'Unknown author'}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6 lg:col-span-1">
          <h3 className="border-b pb-2 text-lg font-semibold">Internal Notes</h3>
          <MatterNotesForm matterId={matter.id} />

          <div className="mt-6 space-y-4">
            {notes.length === 0 ? (
              <p className="text-sm text-muted-foreground">No notes recorded.</p>
            ) : notes.map((note) => (
              <div key={note.id} className="rounded bg-muted/30 p-3 text-sm">
                <div className="whitespace-pre-wrap">{note.content}</div>
                <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-semibold uppercase">{note.visibility}</span>
                  <span>{note.author?.display_name || 'Unknown author'} - {new Date(note.created_at).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
