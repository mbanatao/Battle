import { PageHeader } from '@/components/dashboard/PageHeader';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import {
  ScanStationForm,
  type ScanFolderOption,
  type ScanMatterOption,
} from './ScanStationForm';

export default async function AssistedScanPage() {
  const context = await requireFirmContext();
  const supabase = await createClient();

  const [matterResult, folderResult] = await Promise.all([
    supabase
      .from('matters')
      .select('id, matter_number, title')
      .eq('firm_id', context.firm.id)
      .in('status', ['prospective', 'open', 'on_hold'])
      .order('matter_number'),
    supabase
      .from('document_folders')
      .select('id, matter_id, name')
      .eq('firm_id', context.firm.id)
      .order('name'),
  ]);

  const matters = (matterResult.data ?? []) as ScanMatterOption[];
  const folders = (folderResult.data ?? []) as ScanFolderOption[];
  const error = matterResult.error ?? folderResult.error;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Secretary Quick Desk"
        title="Scan and File"
        description="Match the paper folder, preview the scanned document, check for duplicates, and place the file into private quarantine without navigating technical storage screens."
      />

      <div className="grid gap-4 md:grid-cols-3">
        <article className="border border-border bg-card p-5">
          <p className="text-sm font-semibold text-primary">Paper first</p>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Read the matter number from the physical folder before choosing the digital matter.
          </p>
        </article>
        <article className="border border-border bg-card p-5">
          <p className="text-sm font-semibold text-primary">Private by default</p>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Bytes go directly to the private matter bucket and are integrity-checked before metadata is recorded.
          </p>
        </article>
        <article className="border border-border bg-card p-5">
          <p className="text-sm font-semibold text-primary">Quarantine enforced</p>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            A successful upload is still unavailable until the private malware scanner reports a verified clean result.
          </p>
        </article>
      </div>

      {error ? (
        <div className="border border-destructive/40 bg-destructive/10 p-5 text-sm text-destructive">
          {error.message}
        </div>
      ) : null}

      <ScanStationForm matters={matters} folders={folders} />
    </div>
  );
}
