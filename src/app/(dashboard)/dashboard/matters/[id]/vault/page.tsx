import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import { CreateFolderForm } from './CreateFolderForm';
import { DocumentDownloadButton } from './DocumentDownloadButton';
import { UploadDocumentForm } from './UploadDocumentForm';

type DocumentFolder = {
  id: string;
  name: string;
};

type VaultVersion = {
  id: string;
  version_number: number;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  sha256: string | null;
  malware_status: string;
  checksum_verification: string;
  created_at: string;
};

type VaultDocument = {
  id: string;
  title: string;
  document_status: string;
  privilege_state: string;
  current_version: number;
  versions: VaultVersion[] | null;
};

export default async function MatterVaultPage({ params }: { params: { id: string } }) {
  const context = await requireFirmContext();
  const supabase = await createClient();

  const { data: matter } = await supabase
    .from('matters')
    .select('id, matter_number, title')
    .eq('firm_id', context.firm.id)
    .eq('id', params.id)
    .single();

  if (!matter) notFound();

  const [{ data: foldersData }, { data: documentsData }] = await Promise.all([
    supabase
      .from('document_folders')
      .select('id, name')
      .eq('firm_id', context.firm.id)
      .eq('matter_id', matter.id)
      .order('name', { ascending: true }),
    supabase
      .from('documents')
      .select(`
        id,
        title,
        document_status,
        privilege_state,
        current_version,
        versions:document_versions(
          id,
          version_number,
          file_name,
          mime_type,
          size_bytes,
          sha256,
          malware_status,
          checksum_verification,
          created_at
        )
      `)
      .eq('firm_id', context.firm.id)
      .eq('matter_id', matter.id)
      .order('created_at', { ascending: false }),
  ]);

  const folders = (foldersData ?? []) as DocumentFolder[];
  const documents = (documentsData ?? []) as unknown as VaultDocument[];

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Private Vault"
        title={`Documents for ${matter.matter_number}`}
        description="Files upload directly to private storage, are integrity-checked, and remain unavailable until malware scanning clears them."
      />

      <div className="mb-4">
        <Link href={`/dashboard/matters/${matter.id}`} className="text-sm font-medium text-primary hover:underline">
          &larr; Back to Matter Workspace
        </Link>
      </div>

      <div className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
        <p className="font-semibold">Scan gate is enforced</p>
        <p className="mt-1 text-xs">
          Upload and SHA-256 verification are live. Downloads remain blocked while malware status is pending; no file is silently treated as clean.
        </p>
      </div>

      <UploadDocumentForm matterId={matter.id} folders={folders} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        <div className="space-y-6 lg:col-span-1">
          <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-semibold">Folders</h3>
            <CreateFolderForm matterId={matter.id} />

            <ul className="mt-4 space-y-2 text-sm">
              <li><span className="font-medium text-primary">All Documents</span></li>
              {folders.map((folder) => (
                <li key={folder.id} className="flex items-center border-l border-muted pl-2 text-muted-foreground">
                  <span className="mr-2">📁</span> {folder.name}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="space-y-4 lg:col-span-3">
          <div className="border-b pb-2">
            <h3 className="text-lg font-semibold">Files</h3>
          </div>

          {documents.length === 0 ? (
            <p className="text-sm text-muted-foreground">No documents uploaded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/50 text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2 font-medium">Name</th>
                    <th className="px-4 py-2 font-medium">Status</th>
                    <th className="px-4 py-2 font-medium">Integrity / Scan</th>
                    <th className="px-4 py-2 font-medium">Version</th>
                    <th className="px-4 py-2 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y border-b">
                  {documents.map((document) => {
                    const latestVersion = [...(document.versions ?? [])]
                      .sort((a, b) => b.version_number - a.version_number)[0];
                    const available = latestVersion?.malware_status === 'clean'
                      && latestVersion.checksum_verification === 'verified';

                    return (
                      <tr key={document.id} className="hover:bg-muted/20">
                        <td className="px-4 py-3">
                          <p className="font-medium">{document.title}</p>
                          <p className="text-xs text-muted-foreground">{latestVersion?.file_name ?? 'Metadata pending'}</p>
                        </td>
                        <td className="px-4 py-3 capitalize">
                          {document.document_status} · {document.privilege_state.replace('_', ' ')}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <p>Checksum: {latestVersion?.checksum_verification ?? 'pending'}</p>
                          <p>Malware scan: {latestVersion?.malware_status ?? 'pending'}</p>
                        </td>
                        <td className="px-4 py-3">v{document.current_version}</td>
                        <td className="px-4 py-3 text-right">
                          {latestVersion ? (
                            <DocumentDownloadButton
                              matterId={matter.id}
                              versionId={latestVersion.id}
                              available={available}
                            />
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
