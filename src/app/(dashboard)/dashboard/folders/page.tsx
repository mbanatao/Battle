import Link from 'next/link';
import { EmptyPanel } from '@/components/dashboard/EmptyPanel';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import {
  formatPhysicalFolderLocation,
  formatPhysicalFolderStatus,
  type PhysicalFolderStatus,
} from '@/lib/validation/physical-folder';
import {
  RegisterPhysicalFolderForm,
  type FolderMatterOption,
} from './RegisterPhysicalFolderForm';

type RelatedMatter = {
  id: string;
  matter_number: string;
  title: string;
};

type RawFolder = {
  id: string;
  folder_code: string;
  volume_number: number;
  cabinet: string;
  drawer: string | null;
  shelf: string | null;
  status: PhysicalFolderStatus;
  current_holder_name: string | null;
  expected_return_at: string | null;
  updated_at: string;
  matter: RelatedMatter | RelatedMatter[] | null;
};

function firstRelated<T>(value: T | T[] | null): T | null {
  return Array.isArray(value) ? value[0] ?? null : value;
}

export default async function PhysicalFoldersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const context = await requireFirmContext();
  const supabase = await createClient();
  const { q = '' } = await searchParams;
  const search = q.trim().toLowerCase();

  const [matterResult, folderResult] = await Promise.all([
    supabase
      .from('matters')
      .select('id, matter_number, title')
      .eq('firm_id', context.firm.id)
      .order('matter_number'),
    supabase
      .from('physical_folders')
      .select(`
        id,
        folder_code,
        volume_number,
        cabinet,
        drawer,
        shelf,
        status,
        current_holder_name,
        expected_return_at,
        updated_at,
        matter:matters!physical_folders_matter_id_fkey(id, matter_number, title)
      `)
      .eq('firm_id', context.firm.id)
      .order('updated_at', { ascending: false }),
  ]);

  const matters = (matterResult.data ?? []) as FolderMatterOption[];
  const folders = ((folderResult.data ?? []) as unknown as RawFolder[])
    .map((folder) => ({ ...folder, matter: firstRelated(folder.matter) }))
    .filter((folder) => {
      if (!search) return true;
      return [
        folder.folder_code,
        folder.matter?.matter_number,
        folder.matter?.title,
        folder.cabinet,
        folder.drawer,
        folder.shelf,
        folder.current_holder_name,
      ]
        .filter(Boolean)
        .some((value) => value!.toLowerCase().includes(search));
    });

  const error = matterResult.error ?? folderResult.error;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Paper File Control"
        title="Find Folder"
        description="Find the approved cabinet location, current holder and complete movement history for each matter's paper file."
      />

      {error ? (
        <div className="border border-destructive/40 bg-destructive/10 p-5 text-sm text-destructive">
          {error.message}
        </div>
      ) : null}

      <section className="border border-border bg-card p-5 md:p-6" aria-labelledby="folder-search-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Quick lookup</p>
            <h2 id="folder-search-heading" className="mt-2 text-2xl font-semibold">
              Search the paper registry
            </h2>
          </div>
          <p className="max-w-xl text-sm leading-6 text-muted-foreground">
            Search by folder code, matter number, client/matter title, cabinet or current holder.
          </p>
        </div>
        <form className="mt-5 flex flex-col gap-3 sm:flex-row" action="/dashboard/folders" method="get">
          <label className="sr-only" htmlFor="folder-search">Search physical folders</label>
          <input
            id="folder-search"
            name="q"
            defaultValue={q}
            placeholder="Folder code, matter, cabinet or holder"
            className="min-h-12 flex-1 rounded-md border border-input bg-background px-4 py-3"
          />
          <button
            type="submit"
            className="min-h-12 rounded-md bg-primary px-6 py-3 font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Find folder
          </button>
        </form>
      </section>

      <section aria-labelledby="registered-folders-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Registry</p>
            <h2 id="registered-folders-heading" className="mt-2 text-2xl font-semibold">
              {search ? `Search results (${folders.length})` : `Registered folders (${folders.length})`}
            </h2>
          </div>
          {search ? (
            <Link href="/dashboard/folders" className="text-sm font-semibold text-primary hover:underline">
              Clear search
            </Link>
          ) : null}
        </div>

        <div className="mt-5">
          {folders.length === 0 ? (
            <EmptyPanel
              title={search ? 'No matching folder' : 'No physical folders registered'}
              description={
                search
                  ? 'Check the folder code, matter number, cabinet or holder and try again.'
                  : 'Register the first paper folder below after a matter has been opened and assigned.'
              }
            />
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {folders.map((folder) => (
                <Link
                  key={folder.id}
                  href={`/dashboard/folders/${folder.id}`}
                  className="border border-border bg-card p-5 transition hover:border-primary/60 hover:bg-accent/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold tracking-wide text-primary">{folder.folder_code}</p>
                      <h3 className="mt-2 text-lg font-semibold">
                        {folder.matter?.matter_number ?? 'Matter unavailable'} — {folder.matter?.title ?? 'Restricted matter'}
                      </h3>
                      <p className="mt-2 text-sm text-muted-foreground">Volume {folder.volume_number}</p>
                    </div>
                    <span className="border border-border bg-background px-2.5 py-1 text-xs font-semibold uppercase tracking-wide">
                      {formatPhysicalFolderStatus(folder.status)}
                    </span>
                  </div>

                  <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="font-semibold text-muted-foreground">Home location</dt>
                      <dd className="mt-1">
                        {formatPhysicalFolderLocation(folder)}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-muted-foreground">Current holder</dt>
                      <dd className="mt-1">{folder.current_holder_name ?? 'In storage'}</dd>
                    </div>
                  </dl>

                  {folder.status === 'checked_out' && folder.expected_return_at ? (
                    <p className="mt-4 border-l-2 border-primary pl-3 text-sm text-muted-foreground">
                      Expected back {new Date(folder.expected_return_at).toLocaleString()}
                    </p>
                  ) : null}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="border border-border bg-card p-5 md:p-6" aria-labelledby="register-folder-heading">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">New paper file</p>
          <h2 id="register-folder-heading" className="mt-2 text-2xl font-semibold">
            Register a physical folder
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            The first location entry and audit event are recorded together. The paper code must match the label placed on the folder.
          </p>
        </div>
        <div className="mt-6">
          <RegisterPhysicalFolderForm matters={matters} />
        </div>
      </section>
    </div>
  );
}
