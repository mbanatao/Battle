import Link from 'next/link';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { LocalQrCode } from '@/components/print/LocalQrCode';
import { requireFirmContext } from '@/lib/auth/current-firm';
import {
  buildAuthenticatedFolderUrl,
  resolveApplicationOrigin,
} from '@/lib/qr/authenticated-folder-link';
import { createClient } from '@/lib/supabase/server';
import {
  formatPhysicalFolderLocation,
  formatPhysicalFolderStatus,
  type PhysicalFolderStatus,
} from '@/lib/validation/physical-folder';
import { PrintFolderButton } from './PrintFolderButton';

type RelatedMatter = {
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
  checked_out_at: string | null;
  expected_return_at: string | null;
  created_at: string;
  updated_at: string;
  matter: RelatedMatter | RelatedMatter[] | null;
};

type Movement = {
  id: string;
  action: string;
  to_status: PhysicalFolderStatus;
  to_cabinet: string;
  to_drawer: string | null;
  to_shelf: string | null;
  to_holder_name: string | null;
  expected_return_at: string | null;
  note: string | null;
  created_at: string;
};

function firstRelated<T>(value: T | T[] | null): T | null {
  return Array.isArray(value) ? value[0] ?? null : value;
}

function movementLabel(action: string): string {
  return action
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default async function PhysicalFolderPrintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const context = await requireFirmContext();
  const supabase = await createClient();
  const requestHeaders = await headers();

  const [folderResult, movementResult] = await Promise.all([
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
        checked_out_at,
        expected_return_at,
        created_at,
        updated_at,
        matter:matters(id, matter_number, title)
      `)
      .eq('firm_id', context.firm.id)
      .eq('id', id)
      .maybeSingle(),
    supabase
      .from('physical_folder_movements')
      .select('id, action, to_status, to_cabinet, to_drawer, to_shelf, to_holder_name, expected_return_at, note, created_at')
      .eq('firm_id', context.firm.id)
      .eq('folder_id', id)
      .order('created_at', { ascending: false })
      .limit(12),
  ]);

  if (!folderResult.data) notFound();

  const rawFolder = folderResult.data as unknown as RawFolder;
  const folder = { ...rawFolder, matter: firstRelated(rawFolder.matter) };
  const movements = (movementResult.data ?? []) as Movement[];
  const printedAt = new Date();
  const applicationOrigin = resolveApplicationOrigin({
    configuredOrigin: process.env.NEXT_PUBLIC_SITE_URL,
    requestHost: requestHeaders.get('x-forwarded-host') ?? requestHeaders.get('host'),
    requestProtocol: requestHeaders.get('x-forwarded-proto'),
    vercelProductionHost:
      process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL,
  });
  const authenticatedFolderUrl = buildAuthenticatedFolderUrl(applicationOrigin, folder.id);

  return (
    <main className="mx-auto max-w-4xl bg-white p-6 text-black print:max-w-none print:p-0">
      <style>{`
        @page { size: A4 portrait; margin: 14mm; }
        @media print {
          body { background: white !important; }
          .print-page { min-height: 268mm; page-break-after: always; }
          .print-page:last-child { page-break-after: auto; }
        }
      `}</style>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/dashboard/folders/${folder.id}`} className="text-sm font-semibold underline">
          Back to folder record
        </Link>
        <PrintFolderButton />
      </div>

      <section className="print-page flex flex-col border-4 border-black p-8" aria-label="Physical folder cover">
        <header className="border-b-4 border-black pb-6 text-center">
          <p className="text-sm font-bold uppercase tracking-[0.3em]">Batalla &amp; Associates</p>
          <h1 className="mt-5 text-4xl font-black uppercase">Physical Matter Folder</h1>
          <p className="mt-3 text-sm font-bold uppercase tracking-[0.2em]">Confidential office record</p>
        </header>

        <div className="mt-8 grid gap-6">
          <div className="grid items-start gap-6 sm:grid-cols-[minmax(0,1fr)_11rem]">
            <div>
              <p className="text-sm font-bold uppercase tracking-wide">Folder code</p>
              <p className="mt-2 break-all text-5xl font-black">{folder.folder_code}</p>
              <p className="mt-5 text-sm font-bold uppercase tracking-wide">Matter title</p>
              <p className="mt-2 text-3xl font-bold leading-tight">{folder.matter?.title ?? 'Restricted matter'}</p>
            </div>

            <div className="border-2 border-black p-3 text-center">
              <LocalQrCode
                value={authenticatedFolderUrl}
                label={`Authenticated folder lookup for ${folder.folder_code}`}
                className="mx-auto h-auto w-full max-w-40"
              />
              <p className="mt-2 text-xs font-bold uppercase leading-4">
                Scan after office sign-in
              </p>
            </div>
          </div>

          <div className="grid gap-6 border-y-2 border-black py-6 sm:grid-cols-2">
            <div>
              <p className="text-sm font-bold uppercase tracking-wide">Matter number</p>
              <p className="mt-2 text-2xl font-bold">{folder.matter?.matter_number ?? 'Restricted matter'}</p>
            </div>
            <div>
              <p className="text-sm font-bold uppercase tracking-wide">Volume</p>
              <p className="mt-2 text-2xl font-bold">{folder.volume_number}</p>
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <p className="text-sm font-bold uppercase tracking-wide">Approved home location</p>
              <p className="mt-2 text-2xl font-bold">{formatPhysicalFolderLocation(folder)}</p>
            </div>
            <div>
              <p className="text-sm font-bold uppercase tracking-wide">Current status</p>
              <p className="mt-2 text-2xl font-bold">{formatPhysicalFolderStatus(folder.status)}</p>
            </div>
          </div>

          {folder.current_holder_name ? (
            <div className="border-4 border-black p-5">
              <p className="text-sm font-bold uppercase tracking-wide">Checked out to</p>
              <p className="mt-2 text-3xl font-black">{folder.current_holder_name}</p>
              <p className="mt-3 text-lg">
                Expected return:{' '}
                <strong>
                  {folder.expected_return_at
                    ? new Date(folder.expected_return_at).toLocaleString()
                    : 'Not recorded'}
                </strong>
              </p>
            </div>
          ) : (
            <div className="border-4 border-black p-5 text-center text-2xl font-black uppercase">
              Return this folder to its approved home location
            </div>
          )}
        </div>

        <footer className="mt-auto border-t-2 border-black pt-5 text-sm leading-6">
          <p className="break-all">
            <strong>Authenticated lookup:</strong> {authenticatedFolderUrl}
          </p>
          <p>Office sign-in and matter authorization are required before the record opens.</p>
          <p>No folder identity is sent to a public QR-generation service.</p>
          <p className="mt-3">Printed {printedAt.toLocaleString()}</p>
        </footer>
      </section>

      <section className="print-page flex flex-col p-2" aria-label="Physical folder movement slip">
        <header className="border-b-4 border-black pb-5">
          <p className="text-sm font-bold uppercase tracking-[0.25em]">Batalla &amp; Associates</p>
          <h2 className="mt-3 text-3xl font-black uppercase">Folder Movement Slip</h2>
          <p className="mt-2 text-lg font-bold">{folder.folder_code} · {folder.matter?.matter_number ?? 'Matter'}</p>
        </header>

        <div className="mt-6 grid gap-4 border-2 border-black p-5 sm:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide">Current status</p>
            <p className="mt-1 text-xl font-bold">{formatPhysicalFolderStatus(folder.status)}</p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wide">Home location</p>
            <p className="mt-1 text-xl font-bold">{formatPhysicalFolderLocation(folder)}</p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wide">Current holder</p>
            <p className="mt-1 text-xl font-bold">{folder.current_holder_name ?? 'In storage'}</p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wide">Expected return</p>
            <p className="mt-1 text-xl font-bold">
              {folder.expected_return_at ? new Date(folder.expected_return_at).toLocaleString() : '—'}
            </p>
          </div>
        </div>

        <h3 className="mt-7 text-xl font-black uppercase">Recent recorded movements</h3>
        <table className="mt-3 w-full border-collapse text-left text-xs">
          <thead>
            <tr>
              <th className="border border-black p-2">Date</th>
              <th className="border border-black p-2">Movement</th>
              <th className="border border-black p-2">Location / holder</th>
              <th className="border border-black p-2">Note</th>
            </tr>
          </thead>
          <tbody>
            {movements.map((movement) => (
              <tr key={movement.id}>
                <td className="border border-black p-2 align-top">{new Date(movement.created_at).toLocaleString()}</td>
                <td className="border border-black p-2 align-top">
                  {movementLabel(movement.action)}<br />
                  {formatPhysicalFolderStatus(movement.to_status)}
                </td>
                <td className="border border-black p-2 align-top">
                  {formatPhysicalFolderLocation({
                    cabinet: movement.to_cabinet,
                    drawer: movement.to_drawer,
                    shelf: movement.to_shelf,
                  })}
                  {movement.to_holder_name ? <><br />Holder: {movement.to_holder_name}</> : null}
                </td>
                <td className="border border-black p-2 align-top">{movement.note ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-8 grid gap-8 sm:grid-cols-2">
          <div className="border-t border-black pt-2 text-sm">Released by / date</div>
          <div className="border-t border-black pt-2 text-sm">Received by / date</div>
        </div>

        <footer className="mt-auto border-t-2 border-black pt-4 text-xs leading-5">
          This paper slip supports the office routine. The authenticated movement ledger remains the authoritative record.
          Printed {printedAt.toLocaleString()}.
        </footer>
      </section>
    </main>
  );
}
