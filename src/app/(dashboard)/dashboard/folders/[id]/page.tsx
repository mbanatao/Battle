import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import {
  formatPhysicalFolderLocation,
  formatPhysicalFolderStatus,
  type PhysicalFolderStatus,
} from '@/lib/validation/physical-folder';
import { PhysicalFolderMovementForm } from './PhysicalFolderMovementForm';

type RelatedMatter = {
  id: string;
  matter_number: string;
  title: string;
};

type RelatedProfile = {
  display_name: string | null;
};

type RawFolder = {
  id: string;
  matter_id: string;
  folder_code: string;
  volume_number: number;
  cabinet: string;
  drawer: string | null;
  shelf: string | null;
  status: PhysicalFolderStatus;
  current_holder_name: string | null;
  checked_out_at: string | null;
  expected_return_at: string | null;
  created_at: string;
  updated_at: string;
  row_version: number;
  matter: RelatedMatter | RelatedMatter[] | null;
};

type RawMovement = {
  id: string;
  action: string;
  from_status: PhysicalFolderStatus | null;
  to_status: PhysicalFolderStatus;
  from_cabinet: string | null;
  from_drawer: string | null;
  from_shelf: string | null;
  to_cabinet: string;
  to_drawer: string | null;
  to_shelf: string | null;
  from_holder_name: string | null;
  to_holder_name: string | null;
  expected_return_at: string | null;
  note: string | null;
  created_at: string;
  actor: RelatedProfile | RelatedProfile[] | null;
};

function firstRelated<T>(value: T | T[] | null): T | null {
  return Array.isArray(value) ? value[0] ?? null : value;
}

function movementLabel(action: string): string {
  const labels: Record<string, string> = {
    registered: 'Folder registered',
    relocated: 'Folder relocated',
    checked_out: 'Folder checked out',
    returned: 'Folder returned',
    marked_missing: 'Folder marked missing',
    found: 'Folder found',
    archived: 'Folder archived',
  };
  return labels[action] ?? action.replaceAll('_', ' ');
}

export default async function PhysicalFolderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const context = await requireFirmContext();
  const supabase = await createClient();

  const [folderResult, movementResult] = await Promise.all([
    supabase
      .from('physical_folders')
      .select(`
        id,
        matter_id,
        folder_code,
        volume_number,
        cabinet,
        drawer,
        shelf,
        status,
        current_holder_name,
        checked_out_at,
        expected_return_at,
        created_at,
        updated_at,
        row_version,
        matter:matters!physical_folders_matter_id_fkey(id, matter_number, title)
      `)
      .eq('firm_id', context.firm.id)
      .eq('id', id)
      .maybeSingle(),
    supabase
      .from('physical_folder_movements')
      .select(`
        id,
        action,
        from_status,
        to_status,
        from_cabinet,
        from_drawer,
        from_shelf,
        to_cabinet,
        to_drawer,
        to_shelf,
        from_holder_name,
        to_holder_name,
        expected_return_at,
        note,
        created_at,
        actor:profiles!physical_folder_movements_actor_user_id_fkey(display_name)
      `)
      .eq('firm_id', context.firm.id)
      .eq('folder_id', id)
      .order('created_at', { ascending: false }),
  ]);

  if (!folderResult.data) notFound();

  const rawFolder = folderResult.data as unknown as RawFolder;
  const folder = { ...rawFolder, matter: firstRelated(rawFolder.matter) };
  const movements = ((movementResult.data ?? []) as unknown as RawMovement[]).map((movement) => ({
    ...movement,
    actor: firstRelated(movement.actor),
  }));

  const error = folderResult.error ?? movementResult.error;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Paper File Control"
        title={folder.folder_code}
        description={`${folder.matter?.matter_number ?? 'Matter'} — ${folder.matter?.title ?? 'Restricted matter'} · Volume ${folder.volume_number}`}
      />

      <div className="flex flex-wrap gap-3">
        <Link
          href="/dashboard/folders"
          className="rounded-md border border-border bg-card px-4 py-2 text-sm font-semibold hover:border-primary/60"
        >
          Back to Find Folder
        </Link>
        <Link
          href={`/dashboard/folders/${folder.id}/print`}
          className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
        >
          Print cover and movement slip
        </Link>
        {folder.matter ? (
          <Link
            href={`/dashboard/matters/${folder.matter.id}`}
            className="rounded-md border border-border bg-card px-4 py-2 text-sm font-semibold hover:border-primary/60"
          >
            Open matter workspace
          </Link>
        ) : null}
      </div>

      {error ? (
        <div className="border border-destructive/40 bg-destructive/10 p-5 text-sm text-destructive">
          {error.message}
        </div>
      ) : null}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4" aria-label="Current folder state">
        <article className="border border-border bg-card p-5">
          <p className="text-sm font-semibold text-muted-foreground">Current status</p>
          <p className="mt-3 text-2xl font-semibold">{formatPhysicalFolderStatus(folder.status)}</p>
        </article>
        <article className="border border-border bg-card p-5">
          <p className="text-sm font-semibold text-muted-foreground">Home location</p>
          <p className="mt-3 text-lg font-semibold">{formatPhysicalFolderLocation(folder)}</p>
        </article>
        <article className="border border-border bg-card p-5">
          <p className="text-sm font-semibold text-muted-foreground">Current holder</p>
          <p className="mt-3 text-lg font-semibold">{folder.current_holder_name ?? 'In storage'}</p>
        </article>
        <article className="border border-border bg-card p-5">
          <p className="text-sm font-semibold text-muted-foreground">Expected return</p>
          <p className="mt-3 text-lg font-semibold">
            {folder.expected_return_at ? new Date(folder.expected_return_at).toLocaleString() : 'Not checked out'}
          </p>
        </article>
      </section>

      <section className="border border-border bg-card p-5 md:p-6" aria-labelledby="movement-heading">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Paper movement</p>
          <h2 id="movement-heading" className="mt-2 text-2xl font-semibold">
            Record the next movement
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            The current location and the append-only movement history are saved in one database transaction. Do not move the paper file without recording it here.
          </p>
        </div>
        <div className="mt-6">
          <PhysicalFolderMovementForm
            folderId={folder.id}
            matterId={folder.matter_id}
            status={folder.status}
            cabinet={folder.cabinet}
            drawer={folder.drawer}
            shelf={folder.shelf}
          />
        </div>
      </section>

      <section aria-labelledby="history-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Chain of custody</p>
            <h2 id="history-heading" className="mt-2 text-2xl font-semibold">
              Movement history
            </h2>
          </div>
          <p className="text-sm text-muted-foreground">Record version {folder.row_version}</p>
        </div>

        <div className="mt-5 space-y-4">
          {movements.map((movement) => (
            <article key={movement.id} className="border border-border bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold">{movementLabel(movement.action)}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {new Date(movement.created_at).toLocaleString()} · {movement.actor?.display_name ?? 'Authorized office user'}
                  </p>
                </div>
                <span className="border border-border bg-background px-2.5 py-1 text-xs font-semibold uppercase tracking-wide">
                  {formatPhysicalFolderStatus(movement.to_status)}
                </span>
              </div>

              <dl className="mt-4 grid gap-4 text-sm md:grid-cols-2">
                <div>
                  <dt className="font-semibold text-muted-foreground">From</dt>
                  <dd className="mt-1">
                    {movement.from_status
                      ? `${formatPhysicalFolderStatus(movement.from_status)} · ${formatPhysicalFolderLocation({
                          cabinet: movement.from_cabinet ?? 'Unrecorded',
                          drawer: movement.from_drawer,
                          shelf: movement.from_shelf,
                        })}`
                      : 'New registration'}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-muted-foreground">To</dt>
                  <dd className="mt-1">
                    {formatPhysicalFolderStatus(movement.to_status)} · {formatPhysicalFolderLocation({
                      cabinet: movement.to_cabinet,
                      drawer: movement.to_drawer,
                      shelf: movement.to_shelf,
                    })}
                  </dd>
                </div>
              </dl>

              {movement.to_holder_name ? (
                <p className="mt-4 border-l-2 border-primary pl-3 text-sm">
                  Holder: <strong>{movement.to_holder_name}</strong>
                  {movement.expected_return_at
                    ? ` · Expected back ${new Date(movement.expected_return_at).toLocaleString()}`
                    : ''}
                </p>
              ) : null}

              {movement.note ? (
                <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{movement.note}</p>
              ) : null}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
